package devis

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func hasLibreOffice() bool {
	_, err := exec.LookPath("soffice")
	return err == nil
}

func TestConvertToPDF(t *testing.T) {
	if !hasLibreOffice() {
		t.Skip("LibreOffice not installed, skipping PDF conversion test")
	}

	templatePath := "../../template/devis_template.xlsx"
	if _, err := os.Stat(templatePath); err != nil {
		t.Skipf("template not found: %v", err)
	}

	outDir := t.TempDir()
	src := filepath.Join(outDir, "test.xlsx")
	data, err := os.ReadFile(templatePath)
	if err != nil {
		t.Fatalf("reading template: %v", err)
	}
	if err := os.WriteFile(src, data, 0o644); err != nil {
		t.Fatalf("writing test xlsx: %v", err)
	}

	pdfPath, err := ConvertToPDF(src, outDir)
	if err != nil {
		t.Fatalf("ConvertToPDF: %v", err)
	}

	if _, err := os.Stat(pdfPath); err != nil {
		t.Fatalf("PDF not found: %v", err)
	}
}

func TestConvertToPDF_BadPath(t *testing.T) {
	if !hasLibreOffice() {
		t.Skip("LibreOffice not installed")
	}

	outDir := t.TempDir()
	_, err := ConvertToPDF("/nonexistent/file.xlsx", outDir)
	if err == nil {
		t.Fatal("expected error for bad input path")
	}
}
