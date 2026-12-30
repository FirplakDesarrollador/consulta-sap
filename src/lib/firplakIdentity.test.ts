import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isFirplakEmail,
  isFirplakMicrosoftUser,
  safeCallbackPath,
} from "./firplakIdentity.ts";

describe("dominio Firplak", () => {
  it("acepta firplak.com y firplak.co sin distinguir mayúsculas", () => {
    assert.equal(isFirplakEmail("Ana.Perez@Firplak.com"), true);
    assert.equal(isFirplakEmail("ana@firplak.co"), true);
  });

  it("rechaza otros dominios, subdominios e invitados", () => {
    assert.equal(isFirplakEmail("ana@gmail.com"), false);
    assert.equal(isFirplakEmail("ana@notfirplak.com"), false);
    assert.equal(isFirplakEmail("ana@mail.firplak.com"), false);
    assert.equal(isFirplakEmail("ana_gmail.com#EXT#@firplak.com"), false);
    assert.equal(isFirplakEmail(undefined), false);
  });
});

describe("usuario de Microsoft vía Supabase", () => {
  it("acepta una cuenta azure con correo de Firplak", () => {
    assert.equal(
      isFirplakMicrosoftUser({
        email: "ana@firplak.com",
        app_metadata: { provider: "azure", providers: ["azure"] },
      }),
      true,
    );
    assert.equal(
      isFirplakMicrosoftUser({
        email: "ana@firplak.co",
        identities: [{ provider: "azure" }],
      }),
      true,
    );
  });

  it("rechaza cuentas de correo y contraseña aunque el correo sea de Firplak", () => {
    assert.equal(
      isFirplakMicrosoftUser({
        email: "ana@firplak.com",
        app_metadata: { provider: "email", providers: ["email"] },
      }),
      false,
    );
  });

  it("rechaza cuentas azure de otros dominios y sesiones vacías", () => {
    assert.equal(
      isFirplakMicrosoftUser({ email: "ana@outlook.com", app_metadata: { provider: "azure" } }),
      false,
    );
    assert.equal(isFirplakMicrosoftUser(null), false);
  });
});

describe("ruta de retorno", () => {
  it("solo permite rutas internas", () => {
    assert.equal(safeCallbackPath("/?modulo=ventas"), "/?modulo=ventas");
    assert.equal(safeCallbackPath("https://evil.com"), "/");
    assert.equal(safeCallbackPath("//evil.com"), "/");
    assert.equal(safeCallbackPath("/\\\\evil.com"), "/");
    assert.equal(safeCallbackPath("/login"), "/");
    assert.equal(safeCallbackPath("/auth/callback"), "/");
    assert.equal(safeCallbackPath(null), "/");
  });
});
