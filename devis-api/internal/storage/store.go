package storage

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/jmoiron/sqlx"
	_ "modernc.org/sqlite"
)

type DevisRecord struct {
	ID         string    `db:"id" json:"id"`
	Nom        string    `db:"nom" json:"nom"`
	Prenom     string    `db:"prenom" json:"prenom"`
	Civilite   string    `db:"civilite" json:"civilite"`
	Operateur  string    `db:"operateur" json:"operateur"`
	VilleDeces string    `db:"ville_deces" json:"villeDeces"`
	CodePostal string    `db:"code_postal" json:"codePostal"`
	Montant    float64   `db:"montant" json:"montant"`
	CreatedAt  time.Time `db:"created_at" json:"createdAt"`
	PDFPath    string    `db:"pdf_path" json:"-"`
}

type Store struct {
	db     *sqlx.DB
	pdfDir string
}

func New(dbPath, pdfDir string) (*Store, error) {
	if err := os.MkdirAll(filepath.Dir(dbPath), 0o755); err != nil {
		return nil, fmt.Errorf("creating db directory: %w", err)
	}
	if err := os.MkdirAll(pdfDir, 0o755); err != nil {
		return nil, fmt.Errorf("creating pdf directory: %w", err)
	}

	db, err := sqlx.Open("sqlite", dbPath+"?_journal_mode=WAL&_busy_timeout=5000")
	if err != nil {
		return nil, fmt.Errorf("opening database: %w", err)
	}

	db.SetMaxOpenConns(1)

	if err := migrate(db); err != nil {
		db.Close()
		return nil, err
	}

	return &Store{db: db, pdfDir: pdfDir}, nil
}

func migrate(db *sqlx.DB) error {
	_, err := db.Exec(`CREATE TABLE IF NOT EXISTS devis (
		id          TEXT PRIMARY KEY,
		nom         TEXT NOT NULL,
		prenom      TEXT NOT NULL,
		civilite    TEXT NOT NULL DEFAULT '',
		operateur   TEXT NOT NULL DEFAULT '',
		ville_deces TEXT NOT NULL DEFAULT '',
		code_postal TEXT NOT NULL DEFAULT '',
		montant     REAL NOT NULL DEFAULT 0,
		created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		pdf_path    TEXT NOT NULL
	)`)
	if err != nil {
		return fmt.Errorf("running migration: %w", err)
	}
	return nil
}

func (s *Store) Insert(r DevisRecord) error {
	_, err := s.db.NamedExec(`INSERT INTO devis (id, nom, prenom, civilite, operateur, ville_deces, code_postal, montant, created_at, pdf_path)
		VALUES (:id, :nom, :prenom, :civilite, :operateur, :ville_deces, :code_postal, :montant, :created_at, :pdf_path)`, r)
	return err
}

func (s *Store) List(limit, offset int) ([]DevisRecord, error) {
	if limit <= 0 {
		limit = 50
	}
	if limit > 200 {
		limit = 200
	}
	var records []DevisRecord
	err := s.db.Select(&records, `SELECT * FROM devis ORDER BY created_at DESC LIMIT ? OFFSET ?`, limit, offset)
	return records, err
}

func (s *Store) Get(id string) (*DevisRecord, error) {
	var r DevisRecord
	err := s.db.Get(&r, `SELECT * FROM devis WHERE id = ?`, id)
	if err != nil {
		return nil, err
	}
	return &r, nil
}

func (s *Store) Delete(id string) error {
	r, err := s.Get(id)
	if err != nil {
		return err
	}
	_ = os.Remove(filepath.Join(s.pdfDir, r.PDFPath))
	_, err = s.db.Exec(`DELETE FROM devis WHERE id = ?`, id)
	return err
}

func (s *Store) PDFPath(filename string) string {
	return filepath.Join(s.pdfDir, filename)
}

func (s *Store) Count() (int, error) {
	var count int
	err := s.db.Get(&count, `SELECT COUNT(*) FROM devis`)
	return count, err
}

func (s *Store) Close() error {
	return s.db.Close()
}
