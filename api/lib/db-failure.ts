const kinds = {
  DB_SCHEMA: ["ER_NO_SUCH_TABLE", "ER_BAD_FIELD_ERROR", "ER_BAD_DB_ERROR", "ER_NO_DEFAULT_FOR_FIELD"],
  DB_CONNECTION: ["ECONNREFUSED","ECONNRESET","ETIMEDOUT","ENOTFOUND","EAI_AGAIN","PROTOCOL_CONNECTION_LOST","ER_CON_COUNT_ERROR"],
  DB_CONFIG: ["ER_ACCESS_DENIED_ERROR","ER_DBACCESS_DENIED_ERROR","ER_TABLEACCESS_DENIED_ERROR","ER_SECURE_TRANSPORT_REQUIRED","ERR_INVALID_URL","HANDSHAKE_SSL_ERROR","DB_URL_INVALID"],
} as const;

export function dbFailure(error: unknown) {
  let current = error;
  for (let i = 0; i < 8 && current && typeof current === "object"; i++) {
    const { code, cause } = current as { code?: unknown; cause?: unknown };
    if (typeof code === "string") {
      for (const [kind, codes] of Object.entries(kinds)) {
        if ((codes as readonly string[]).includes(code)) return { kind, code };
      }
    }
    current = cause;
  }
  return { kind: "SERVER_ERROR", code: "UNCLASSIFIED" };
}
