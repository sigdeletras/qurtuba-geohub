import { describe, expect, it } from "vitest";
import { candidateSourceForQuery } from "./viewer-search";

describe("candidateSourceForQuery", () => {
  it("preserves cadastral intent from the original query", () => {
    expect(candidateSourceForQuery("6250102UG4965S")).toBe("cadastral");
    expect(candidateSourceForQuery("6250102UG4965S0001AB")).toBe("cadastral");
  });

  it("classifies ordinary candidate queries as text", () => {
    expect(candidateSourceForQuery("CALLE PLATA 2, Córdoba")).toBe("text");
  });
});
