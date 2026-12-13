package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"strings"
	"testing"

	"devis-api/internal/devis"
)

func TestMain(m *testing.M) {
	*templatePath = "./template/devis_template.xlsx"
	*operateursPath = "./data/operateurs.xlsx"
	dir, err := os.MkdirTemp("", "devis-test-*")
	if err != nil {
		panic(err)
	}
	*workDir = dir
	code := m.Run()
	_ = os.RemoveAll(dir)
	os.Exit(code)
}

func TestSafe(t *testing.T) {
	tests := []struct {
		input string
		want  string
	}{
		{"Dupont", "Dupont"},
		{"Jean-Pierre", "Jean_Pierre"},
		{"O'Brien", "O_Brien"},
		{"", "devis"},
		{"123", "123"},
		{"café", "caf_"},
		{"A B", "A_B"},
	}
	for _, tc := range tests {
		got := safe(tc.input)
		if got != tc.want {
			t.Errorf("safe(%q) = %q, want %q", tc.input, got, tc.want)
		}
	}
}

func TestValidate(t *testing.T) {
	tests := []struct {
		name    string
		d       devis.Devis
		wantErr bool
	}{
		{"valid", devis.Devis{Nom: "Dupont", Prenom: "Jean", Prestations: map[string]float64{"704NTR": 1}}, false},
		{"missing nom", devis.Devis{Nom: "", Prenom: "Jean", Prestations: map[string]float64{"704NTR": 1}}, true},
		{"missing prenom", devis.Devis{Nom: "Dupont", Prenom: "", Prestations: map[string]float64{"704NTR": 1}}, true},
		{"no prestations", devis.Devis{Nom: "Dupont", Prenom: "Jean", Prestations: map[string]float64{}}, true},
		{"nil prestations", devis.Devis{Nom: "Dupont", Prenom: "Jean", Prestations: nil}, true},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			err := validate(tc.d)
			if (err != nil) != tc.wantErr {
				t.Errorf("validate() error = %v, wantErr %v", err, tc.wantErr)
			}
		})
	}
}

func TestWithCORS(t *testing.T) {
	inner := func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}
	handler := withCORS(inner)

	t.Run("OPTIONS returns no content", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodOptions, "/api/devis", nil)
		w := httptest.NewRecorder()
		handler(w, req)
		if w.Code != http.StatusNoContent {
			t.Fatalf("expected 204, got %d", w.Code)
		}
		if w.Header().Get("Access-Control-Allow-Origin") != "*" {
			t.Fatal("missing CORS header")
		}
	})

	t.Run("GET sets CORS headers", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/test", nil)
		w := httptest.NewRecorder()
		handler(w, req)
		if w.Header().Get("Access-Control-Allow-Origin") != "*" {
			t.Fatal("missing CORS header")
		}
		if w.Header().Get("Access-Control-Allow-Methods") != "GET, POST, DELETE, OPTIONS" {
			t.Fatal("wrong Allow-Methods")
		}
	})
}

func TestWriteJSON(t *testing.T) {
	w := httptest.NewRecorder()
	writeJSON(w, http.StatusCreated, map[string]string{"key": "value"})

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", w.Code)
	}
	if ct := w.Header().Get("Content-Type"); ct != "application/json" {
		t.Fatalf("expected application/json, got %q", ct)
	}
	var body map[string]string
	if err := json.NewDecoder(w.Body).Decode(&body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body["key"] != "value" {
		t.Fatalf("expected value, got %q", body["key"])
	}
}

func TestWriteError(t *testing.T) {
	w := httptest.NewRecorder()
	writeError(w, http.StatusBadRequest, "test error")

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
	var body map[string]string
	if err := json.NewDecoder(w.Body).Decode(&body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body["error"] != "test error" {
		t.Fatalf("expected 'test error', got %q", body["error"])
	}
	if body["timestamp"] == "" {
		t.Fatal("expected timestamp")
	}
}

func TestHandleGenererDevis_InvalidJSON(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/api/devis", strings.NewReader("{invalid"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestHandleGenererDevis_MissingFields(t *testing.T) {
	body := `{"nom":"","prenom":"","prestations":{"704NTR":1}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestHandleGenererDevis_NoPrestations(t *testing.T) {
	body := `{"nom":"Dupont","prenom":"Jean","prestations":{}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestHandleGenererDevis_ValidXLSX(t *testing.T) {
	body := `{"nom":"Dupont","prenom":"Jean","civilite":"M","dateNaissance":"12/03/1950","dateDeces":"28/06/2026","heureDeces":"14h30","villeDeces":"Nanterre","codePostal":"92000","dateAdmission":"01/07/2026","heureAdmission":"09h00","dateDepart":"03/07/2026","heureDepart":"10h00","operateur":"Test","dateCommande":"01/07/2026","prestations":{"704NTR":1}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis?format=xlsx", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d, body: %s", w.Code, w.Body.String())
	}
	ct := w.Header().Get("Content-Type")
	if !strings.Contains(ct, "spreadsheetml") {
		t.Fatalf("expected xlsx content-type, got %q", ct)
	}
}

func TestHandleListerPrestations(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/prestations", nil)
	w := httptest.NewRecorder()
	handleListerPrestations(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	var prestations []map[string]any
	if err := json.NewDecoder(w.Body).Decode(&prestations); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(prestations) == 0 {
		t.Fatal("expected at least one prestation")
	}
}

func TestHandleGenererDevis_ValidPDF(t *testing.T) {
	if _, err := exec.LookPath("soffice"); err != nil {
		t.Skip("LibreOffice not installed")
	}
	body := `{"nom":"Dupont","prenom":"Jean","civilite":"M","dateNaissance":"12/03/1950","dateDeces":"28/06/2026","heureDeces":"14h30","villeDeces":"Nanterre","codePostal":"92000","dateAdmission":"01/07/2026","heureAdmission":"09h00","dateDepart":"03/07/2026","heureDepart":"10h00","operateur":"Test","dateCommande":"01/07/2026","prestations":{"704NTR":1}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d, body: %s", w.Code, w.Body.String())
	}
	if ct := w.Header().Get("Content-Type"); !strings.Contains(ct, "pdf") {
		t.Fatalf("expected pdf content-type, got %q", ct)
	}
}

func TestHandleGenererDevis_AllFieldsXLSX(t *testing.T) {
	body := `{"nom":"Dupont","prenom":"Jean","civilite":"M","nomNaissance":"Martin","dateNaissance":"12/03/1950","dateDeces":"28/06/2026","heureDeces":"14h30","villeDeces":"Nanterre","codePostal":"92000","dateAdmission":"01/07/2026","heureAdmission":"09h00","dateDepart":"03/07/2026","heureDepart":"10h00","operateur":"Pompes Funèbres Générales de Nanterre","dateCommande":"01/07/2026","tailleDefunt":"175","epaulement":"45","coudeACoude":"52","epaisseur":"25","initiales":"JD","paiementChequeDepart":true,"tresGrand":true,"arriveeNuit":true,"prestations":{"704NTR":2}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis?format=xlsx", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleGenererDevis_LongOperateurXLSX(t *testing.T) {
	body := `{"nom":"` + strings.Repeat("A", 100) + `","prenom":"` + strings.Repeat("B", 100) + `","civilite":"Mme","dateNaissance":"01/01/1940","dateDeces":"01/01/2026","heureDeces":"08h00","villeDeces":"Paris","codePostal":"75001","operateur":"` + strings.Repeat("Op ", 50) + `","dateCommande":"02/01/2026","prestations":{"704NTR":1}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis?format=xlsx", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleGenererDevis_CiviliteMonsieur(t *testing.T) {
	body := `{"nom":"Test","prenom":"User","civilite":"Monsieur","dateNaissance":"","dateDeces":"","heureDeces":"","villeDeces":"","codePostal":"","operateur":"","dateCommande":"","prestations":{"704NTR":1}}`
	req := httptest.NewRequest(http.MethodPost, "/api/devis?format=xlsx", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handleGenererDevis(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d, body: %s", w.Code, w.Body.String())
	}
}

func TestErrBadRequest(t *testing.T) {
	err := errBadRequest("some error")
	if err.Error() != "some error" {
		t.Fatalf("expected 'some error', got %q", err.Error())
	}
}
