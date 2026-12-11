-- TC-15 / R-11: no personnummer, passport or immigration-document fields in the public schema.
-- Form fields and seed data are scanned by src/domain/prohibited-fields.test.ts.

select plan(2);

select is_empty(
  $$select table_name || '.' || column_name from information_schema.columns
    where table_schema = 'public'
      and column_name ~* '(personnummer|person_?nummer|personal_?id(entity)?_?num|passport|immigration|samordningsnummer|coordination_?number|national_?id)'$$,
  'TC-15 no column in schema public is named like a personal identity number, passport or immigration document');

select is_empty(
  $$select specific_name || '(' || parameter_name || ')' from information_schema.parameters
    where specific_schema = 'public'
      and parameter_name ~* '(personnummer|person_?nummer|personal_?id(entity)?_?num|passport|immigration|samordningsnummer|coordination_?number|national_?id)'$$,
  'TC-15 no public function takes such a parameter');

select * from finish();
