import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function badRequest(message = "Invalid request", extra = {}) {
  return NextResponse.json({ error: message, code: "BAD_REQUEST", ...extra }, { status: 400 });
}

export function fromZodError(error) {
  const first = error.issues[0];
  return badRequest(first?.message || "Invalid input", {
    fieldErrors: error.flatten().fieldErrors,
  });
}

/** Wraps a route handler body: parses+validates JSON against a zod schema, or returns a 400. */
export async function parseJson(request, schema) {
  let body;
  try {
    body = await request.json();
  } catch {
    return { error: badRequest("Request body must be valid JSON") };
  }

  try {
    const data = schema.parse(body);
    return { data };
  } catch (err) {
    if (err instanceof ZodError) return { error: fromZodError(err) };
    throw err;
  }
}

export function serverError(err, message = "Something went wrong") {
  console.error(message, err);
  return NextResponse.json({ error: message, code: "SERVER_ERROR" }, { status: 500 });
}
