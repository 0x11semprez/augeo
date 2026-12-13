package storage

import (
	"fmt"
	"time"

	"github.com/jmoiron/sqlx"
	_ "github.com/lib/pq"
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
	PDFData    []byte    `db:"pdf_data" json:"-"`
}

type Store struct {
	db *sqlx.DB
}

func New(databaseURL string) (*Store, error) {
	db, err := sqlx.Open("postgres", databaseURL)
	if err != nil {
		return nil, fmt.Errorf("opening database: %w", err)
	}

	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(5)

	if err := db.Ping(); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("connecting to database: %w", err)
	}

	if err := migrate(db); err != nil {
		_ = db.Close()
		return nil, err
	}

	return &Store{db: db}, nil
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
		montant     DOUBLE PRECISION NOT NULL DEFAULT 0,
		created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		pdf_data    BYTEA NOT NULL
	)`)
	if err != nil {
		return fmt.Errorf("running migration: %w", err)
	}
	return nil
}

func (s *Store) Insert(r DevisRecord) error {
	_, err := s.db.Exec(`INSERT INTO devis (id, nom, prenom, civilite, operateur, ville_deces, code_postal, montant, created_at, pdf_data)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
		r.ID, r.Nom, r.Prenom, r.Civilite, r.Operateur, r.VilleDeces, r.CodePostal, r.Montant, r.CreatedAt, r.PDFData)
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
	err := s.db.Select(&records, `SELECT id, nom, prenom, civilite, operateur, ville_deces, code_postal, montant, created_at FROM devis ORDER BY created_at DESC LIMIT $1 OFFSET $2`, limit, offset)
	return records, err
}

func (s *Store) GetPDF(id string) ([]byte, string, string, error) {
	var r struct {
		Nom     string `db:"nom"`
		Prenom  string `db:"prenom"`
		PDFData []byte `db:"pdf_data"`
	}
	err := s.db.Get(&r, `SELECT nom, prenom, pdf_data FROM devis WHERE id = $1`, id)
	if err != nil {
		return nil, "", "", err
	}
	return r.PDFData, r.Nom, r.Prenom, nil
}

func (s *Store) Delete(id string) error {
	res, err := s.db.Exec(`DELETE FROM devis WHERE id = $1`, id)
	if err != nil {
		return err
	}
	rows, _ := res.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("not found")
	}
	return nil
}

func (s *Store) Count() (int, error) {
	var count int
	err := s.db.Get(&count, `SELECT COUNT(*) FROM devis`)
	return count, err
}

func (s *Store) Close() error {
	return s.db.Close()
}
