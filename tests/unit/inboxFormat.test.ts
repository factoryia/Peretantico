import { describe, expect, it } from "vitest";
import { contactAvatarTone, contactInitials } from "../../src/features/inbox/utils/format";

describe("contactInitials", () => {
  it("usa las primeras letras de nombre y apellido", () => {
    expect(contactInitials("Santiago Suescun Beltran")).toBe("SS");
  });

  it("ignora emojis en el nombre", () => {
    expect(contactInitials("i🐶")).toBe("I");
    expect(contactInitials("🐶 Nohra")).toBe("NO");
  });

  it("no muestra el carácter de reemplazo", () => {
    expect(contactInitials("i🐶")).not.toMatch(/�|\?/);
  });

  it("cae al teléfono si no hay letras", () => {
    expect(contactInitials("+573001112233")).toBe("33");
  });
});

describe("contactAvatarTone", () => {
  it("es estable para el mismo nombre", () => {
    expect(contactAvatarTone("Sandra Milena")).toBe(contactAvatarTone("Sandra Milena"));
  });
});
