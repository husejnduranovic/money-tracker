import { z } from 'zod';

/**
 * Every id we accept or return. Always in small letters: the database treats "AB" and "ab" as the
 * same id, so without this a comparison in our code could say "different" for the same person.
 */
export const idSchema = z.uuid().toLowerCase();
