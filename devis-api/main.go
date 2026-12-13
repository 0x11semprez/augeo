// Command devis-api: HTTP server that generates, from an Excel template, a
// "Maison Funéraire du Mont Valérien - Nanterre" quote/order form filled in
// with data sent by a frontend, and returns it as a PDF.
//
// Start with:
//
//	go run . -addr :8080 -template ./template/devis_template.xlsx
//
// System requirement: LibreOffice (libreoffice-calc package) must be
// installed for PDF conversion.
package main

import (
	"encoding/json"
	"flag"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"devis-api/internal/devis"
	"devis-api/internal/generator"
	"devis-api/internal/storage"

	"github.com/google/uuid"
)

var (
	addr           = flag.String("addr", ":8080", "server listen address")
	templatePath   = flag.String("template", "./template/devis_template.xlsx", "path to the template workbook")
	operateursPath = flag.String("operateurs", "./data/operateurs.xlsx", "path to the funeral operators workbook")
	workDir        = flag.String("workdir", "./tmp", "working directory for generated files")
)

var store *storage.Store

func main() {
	flag.Parse()

	if _, err := os.Stat(*templatePath); err != nil {
		log.Fatalf("template not found (%s): %v", *templatePath, err)
	}
	if err := os.MkdirAll(*workDir, 0o755); err != nil {
		log.Fatalf("could not create working directory: %v", err)
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL != "" {
		var err error
		store, err = storage.New(dbURL)
		if err != nil {
			log.Fatalf("could not connect to database: %v", err)
		}
		defer func() { _ = store.Close() }()
		log.Println("connected to PostgreSQL database")
	} else {
		log.Println("DATABASE_URL not set, devis history disabled")
	}

	operateurs, err := devis.ListerOperateurs(*operateursPath)
	if err != nil {
		log.Fatalf("could not read funeral operators (%s): %v", *operateursPath, err)
	}
	communes, err := devis.ChargerCommunesParCodePostal(*operateursPath)
	if err != nil {
		log.Fatalf("could not read postal codes (%s): %v", *operateursPath, err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/devis", withCORS(handleGenererDevis))
	mux.HandleFunc("GET /api/devis", withCORS(handleListerDevis))
	mux.HandleFunc("GET /api/devis/{id}", withCORS(handleGetDevisPDF))
	mux.HandleFunc("DELETE /api/devis/{id}", withCORS(handleDeleteDevis))
	mux.HandleFunc("OPTIONS /api/devis", withCORS(func(w http.ResponseWriter, r *http.Request) {}))
	mux.HandleFunc("OPTIONS /api/devis/{id}", withCORS(func(w http.ResponseWriter, r *http.Request) {}))
	mux.HandleFunc("GET /api/prestations", withCORS(handleListerPrestations))
	mux.HandleFunc("OPTIONS /api/prestations", withCORS(func(w http.ResponseWriter, r *http.Request) {}))
	mux.HandleFunc("GET /api/operateurs", withCORS(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, operateurs)
	}))
	mux.HandleFunc("OPTIONS /api/operateurs", withCORS(func(w http.ResponseWriter, r *http.Request) {}))
	mux.HandleFunc("GET /api/villes", withCORS(func(w http.ResponseWriter, r *http.Request) {
		villes := communes[r.URL.Query().Get("codePostal")]
		if villes == nil {
			villes = []string{}
		}
		writeJSON(w, http.StatusOK, villes)
	}))
	mux.HandleFunc("OPTIONS /api/villes", withCORS(func(w http.ResponseWriter, r *http.Request) {}))
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	log.Printf("devis-api server started on %s (template: %s, operateurs: %s)", *addr, *templatePath, *operateursPath)
	log.Fatal(http.ListenAndServe(*addr, mux))
}

func withCORS(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

func handleListerPrestations(w http.ResponseWriter, r *http.Request) {
	lignes, err := generator.ListerPrestationsDisponibles(*templatePath)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read prestations: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, lignes)
}

func handleGenererDevis(w http.ResponseWriter, r *http.Request) {
	var d devis.Devis
	if err := json.NewDecoder(r.Body).Decode(&d); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON: "+err.Error())
		return
	}
	if err := validate(d); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	id := uuid.NewString()
	xlsxPath := filepath.Join(*workDir, id+".xlsx")

	if err := generator.GenerateXLSX(d, *templatePath, xlsxPath); err != nil {
		writeError(w, http.StatusInternalServerError, "could not generate devis: "+err.Error())
		return
	}
	defer func() { _ = os.Remove(xlsxPath) }()

	fileName := "devis_" + safe(d.Nom) + "_" + safe(d.Prenom)

	if r.URL.Query().Get("format") == "xlsx" {
		w.Header().Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
		w.Header().Set("Content-Disposition", `attachment; filename="`+fileName+`.xlsx"`)
		http.ServeFile(w, r, xlsxPath)
		return
	}

	pdfPath, err := devis.ConvertToPDF(xlsxPath, *workDir)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not convert to PDF: "+err.Error())
		return
	}
	defer func() { _ = os.Remove(pdfPath) }()

	if store != nil {
		pdfBytes, readErr := os.ReadFile(pdfPath)
		if readErr != nil {
			log.Printf("warning: could not read PDF for storage: %v", readErr)
		} else {
			total := readTotalFromXLSX(xlsxPath)
			record := storage.DevisRecord{
				ID:         id,
				Nom:        d.Nom,
				Prenom:     d.Prenom,
				Civilite:   d.Civilite,
				Operateur:  d.Operateur,
				VilleDeces: d.VilleDeces,
				CodePostal: d.CodePostal,
				Montant:    total,
				CreatedAt:  time.Now(),
				PDFData:    pdfBytes,
			}
			if insertErr := store.Insert(record); insertErr != nil {
				log.Printf("warning: could not save devis record: %v", insertErr)
			}
		}
	}

	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", `attachment; filename="`+fileName+`.pdf"`)
	w.Header().Set("X-Devis-Id", id)
	http.ServeFile(w, r, pdfPath)
}

func requireStore(w http.ResponseWriter) bool {
	if store == nil {
		writeError(w, http.StatusServiceUnavailable, "database not configured")
		return false
	}
	return true
}

func handleListerDevis(w http.ResponseWriter, r *http.Request) {
	if !requireStore(w) {
		return
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	offset, _ := strconv.Atoi(r.URL.Query().Get("offset"))

	records, err := store.List(limit, offset)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not list devis: "+err.Error())
		return
	}

	total, err := store.Count()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not count devis: "+err.Error())
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"data":  records,
		"total": total,
	})
}

func handleGetDevisPDF(w http.ResponseWriter, r *http.Request) {
	if !requireStore(w) {
		return
	}
	id := r.PathValue("id")
	pdfData, nom, prenom, err := store.GetPDF(id)
	if err != nil {
		writeError(w, http.StatusNotFound, "devis not found")
		return
	}

	fileName := "devis_" + safe(nom) + "_" + safe(prenom) + ".pdf"
	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", `attachment; filename="`+fileName+`"`)
	w.Header().Set("Content-Length", strconv.Itoa(len(pdfData)))
	_, _ = w.Write(pdfData)
}

func handleDeleteDevis(w http.ResponseWriter, r *http.Request) {
	if !requireStore(w) {
		return
	}
	id := r.PathValue("id")
	if err := store.Delete(id); err != nil {
		writeError(w, http.StatusNotFound, "devis not found")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func validate(d devis.Devis) error {
	if d.Nom == "" || d.Prenom == "" {
		return errBadRequest("the deceased's last name and first name are required")
	}
	if len(d.Prestations) == 0 {
		return errBadRequest("at least one prestation must be provided")
	}
	return nil
}

type errBadRequest string

func (e errBadRequest) Error() string { return string(e) }

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message, "timestamp": time.Now().Format(time.RFC3339)})
}

func safe(s string) string {
	out := make([]rune, 0, len(s))
	for _, r := range s {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9':
			out = append(out, r)
		default:
			out = append(out, '_')
		}
	}
	if len(out) == 0 {
		return "devis"
	}
	return string(out)
}

func readTotalFromXLSX(xlsxPath string) float64 {
	// Best-effort: open the generated xlsx and read the total cell.
	// If anything fails, return 0 — the PDF is still served.
	f, err := generator.OpenForReading(xlsxPath)
	if err != nil {
		return 0
	}
	defer func() { _ = f.Close() }()
	val, err := f.GetCellValue(generator.SheetName, "G26")
	if err != nil {
		return 0
	}
	total, _ := strconv.ParseFloat(val, 64)
	return total
}


