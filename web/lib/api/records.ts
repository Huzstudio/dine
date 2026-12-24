/** JSON payloads in the Dine HTTP contract; contains no database/client model. */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
