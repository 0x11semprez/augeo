import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FormData } from "../types";
import {
  fetchDevisPdf,
  fetchOperateurs,
  fetchPrestations,
  fetchVilles,
} from "../api";

const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchPrestations", () => {
  it("returns prestations on success", async () => {
    const data = [{ Code: "P01", Libelle: "Test", PrixTTC: 100 }];
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(data),
    });
    const result = await fetchPrestations();
    expect(result).toEqual(data);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/prestations"),
    );
  });

  it("throws on failure", async () => {
    mockFetch.mockResolvedValue({ ok: false });
    await expect(fetchPrestations()).rejects.toThrow("prestations");
  });
});

describe("fetchOperateurs", () => {
  it("returns operateurs on success", async () => {
    const data = [{ nom: "Martin", email: "m@test.fr", telephone: "01" }];
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(data),
    });
    const result = await fetchOperateurs();
    expect(result).toEqual(data);
  });

  it("throws on failure", async () => {
    mockFetch.mockResolvedValue({ ok: false });
    await expect(fetchOperateurs()).rejects.toThrow("operateurs");
  });
});

describe("fetchVilles", () => {
  it("returns villes on success", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(["Nanterre"]),
    });
    const result = await fetchVilles("92000");
    expect(result).toEqual(["Nanterre"]);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("codePostal=92000"),
    );
  });

  it("returns empty array on failure", async () => {
    mockFetch.mockResolvedValue({ ok: false });
    const result = await fetchVilles("00000");
    expect(result).toEqual([]);
  });
});

describe("fetchDevisPdf", () => {
  const formData: FormData = {
    initiales: "JD",
    civilite: "M",
    nom: "DUPONT",
    nomNaissance: "",
    prenom: "Jean",
    dateNaissance: "1990-05-24",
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

  it("returns a blob on success", async () => {
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    mockFetch.mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(blob),
    });
    const result = await fetchDevisPdf(formData, { PRE01: 1 });
    expect(result).toBeInstanceOf(Blob);
  });

  it("sends dates in French format", async () => {
    const blob = new Blob(["pdf"]);
    mockFetch.mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(blob),
    });
    await fetchDevisPdf(formData, { PRE01: 1 });
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.dateNaissance).toBe("24/05/1990");
    expect(body.heureDeces).toBe("10h00");
  });

  it("throws with API error message", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "nom manquant" }),
    });
    await expect(fetchDevisPdf(formData, {})).rejects.toThrow("nom manquant");
  });

  it("throws fallback message when JSON parse fails", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.reject(new Error("parse")),
    });
    await expect(fetchDevisPdf(formData, {})).rejects.toThrow(
      "La génération du devis a échoué.",
    );
  });
});
