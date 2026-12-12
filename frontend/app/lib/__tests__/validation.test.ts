import { describe, expect, it } from "vitest";
import type { FormData, SelectedPrestations } from "../types";
import { validateDevis } from "../validation";

const baseData: FormData = {
  initiales: "JD",
  civilite: "M",
  nom: "DUPONT",
  nomNaissance: "",
  prenom: "Jean",
  dateNaissance: "1950-01-01",
  dateDeces: "2024-01-15",
  heureDeces: "10:00",
  villeDeces: "Nanterre",
  codePostal: "92000",
  tailleDefunt: "",
  epaulement: "",
  coudeACoude: "",
  epaisseur: "",
  dateAdmission: "2024-01-16",
  heureAdmission: "08:00",
  dateDepart: "2024-01-17",
  heureDepart: "10:00",
  operateur: "",
  paiementChequeDepart: false,
  tresGrand: false,
  arriveeNuit: false,
};

const validSelection: SelectedPrestations = { PRE01: true };

describe("validateDevis", () => {
  it("returns null when data is valid", () => {
    expect(validateDevis(baseData, validSelection)).toBeNull();
  });

  it("requires nom", () => {
    const data = { ...baseData, nom: "" };
    expect(validateDevis(data, validSelection)).toContain("nom");
  });

  it("requires prenom", () => {
    const data = { ...baseData, prenom: "  " };
    expect(validateDevis(data, validSelection)).toContain("nom");
  });

  it("rejects departure date before admission", () => {
    const data = {
      ...baseData,
      dateAdmission: "2024-01-17",
      dateDepart: "2024-01-16",
    };
    expect(validateDevis(data, validSelection)).toContain("date de départ");
  });

  it("rejects departure time before admission on same day", () => {
    const data = {
      ...baseData,
      dateAdmission: "2024-01-17",
      dateDepart: "2024-01-17",
      heureAdmission: "14:00",
      heureDepart: "10:00",
    };
    expect(validateDevis(data, validSelection)).toContain("heure de départ");
  });

  it("allows same time on different days", () => {
    const data = {
      ...baseData,
      dateAdmission: "2024-01-16",
      dateDepart: "2024-01-17",
      heureAdmission: "14:00",
      heureDepart: "10:00",
    };
    expect(validateDevis(data, validSelection)).toBeNull();
  });

  it("requires at least one prestation", () => {
    expect(validateDevis(baseData, {})).toContain("prestation");
  });

  it("ignores false prestations", () => {
    expect(validateDevis(baseData, { PRE01: false })).toContain("prestation");
  });

  it("skips date checks when dates are empty", () => {
    const data = {
      ...baseData,
      dateAdmission: "",
      dateDepart: "",
      heureAdmission: "",
      heureDepart: "",
    };
    expect(validateDevis(data, validSelection)).toBeNull();
  });
});
