import { expect, it } from "vitest";
import { dbFailure } from "./db-failure";
it.each([
  ["ER_NO_SUCH_TABLE","DB_SCHEMA"],
  ["ER_BAD_FIELD_ERROR","DB_SCHEMA"],
  ["ECONNREFUSED","DB_CONNECTION"],
  ["ER_ACCESS_DENIED_ERROR","DB_CONFIG"],
])("classifies nested %s", (code,kind) => {
  expect(dbFailure({cause:{cause:{code,message:"private"}}})).toEqual({code,kind});
});
it("does not return unknown error contents", () => {
  expect(dbFailure({message:"private",code:"unknown"})).toEqual({kind:"SERVER_ERROR",code:"UNCLASSIFIED"});
});
