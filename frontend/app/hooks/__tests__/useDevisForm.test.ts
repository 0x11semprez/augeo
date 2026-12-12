import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDevisForm } from "../useDevisForm";

describe("useDevisForm", () => {
  it("starts with initial data", () => {
    const { result } = renderHook(() => useDevisForm());
    expect(result.current.data.nom).toBe("");
    expect(result.current.data.civilite).toBe("M");
    expect(result.current.data.villeDeces).toBe("Nanterre");
    expect(result.current.selectedCount).toBe(0);
  });

  it("updateField sets a field value", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => result.current.updateField("nom", "DUPONT"));
    expect(result.current.data.nom).toBe("DUPONT");
  });

  it("pushes dateDeces forward when dateNaissance is set after it", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => result.current.updateField("dateDeces", "2020-01-01"));
    act(() => result.current.updateField("dateNaissance", "2021-01-01"));
    expect(result.current.data.dateDeces).toBe("2021-01-01");
  });

  it("pushes dateDepart forward when dateAdmission is set after it", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => result.current.updateField("dateDepart", "2024-01-15"));
    act(() => result.current.updateField("dateAdmission", "2024-01-16"));
    expect(result.current.data.dateDepart).toBe("2024-01-16");
  });

  it("pushes heureDepart forward when same day and heureAdmission is later", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => {
      result.current.updateField("dateAdmission", "2024-01-16");
      result.current.updateField("dateDepart", "2024-01-16");
    });
    act(() => result.current.updateField("heureDepart", "08:00"));
    act(() => result.current.updateField("heureAdmission", "10:00"));
    expect(result.current.data.heureDepart).toBe("10:00");
  });

  it("toggleMention toggles a boolean field", () => {
    const { result } = renderHook(() => useDevisForm());
    expect(result.current.data.tresGrand).toBe(false);
    act(() => result.current.toggleMention("tresGrand", true));
    expect(result.current.data.tresGrand).toBe(true);
    act(() => result.current.toggleMention("tresGrand", false));
    expect(result.current.data.tresGrand).toBe(false);
  });

  it("setVilleDeces updates villeDeces", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => result.current.setVilleDeces("Paris"));
    expect(result.current.data.villeDeces).toBe("Paris");
  });

  it("togglePrestation toggles selection", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => result.current.togglePrestation("P01"));
    expect(result.current.selectedPrestations.P01).toBe(true);
    expect(result.current.selectedCount).toBe(1);
    act(() => result.current.togglePrestation("P01"));
    expect(result.current.selectedPrestations.P01).toBe(false);
    expect(result.current.selectedCount).toBe(0);
  });

  it("reset restores initial state", () => {
    const { result } = renderHook(() => useDevisForm());
    act(() => {
      result.current.updateField("nom", "DUPONT");
      result.current.togglePrestation("P01");
    });
    const prevKey = result.current.formKey;
    act(() => result.current.reset());
    expect(result.current.data.nom).toBe("");
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.formKey).toBe(prevKey + 1);
  });
});
