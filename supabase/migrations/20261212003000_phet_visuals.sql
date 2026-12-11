-- PhET simulations join the visuals library (William, 12 Dec 2026: "my own visuals are basically PhET simulations rebuilt simpler").
-- Additive: one visuals row per simulation, kind 'phet', skipped if already there.
insert into public.visuals (title, kind, params, note)
select v.title, v.kind, v.params, v.note from (values
  ('PhET: Area Builder', 'phet', jsonb_build_object('slug','area-builder'), 'PhET simulation · maths'),
  ('PhET: Area Model Multiplication', 'phet', jsonb_build_object('slug','area-model-multiplication'), 'PhET simulation · maths'),
  ('PhET: Arithmetic', 'phet', jsonb_build_object('slug','arithmetic'), 'PhET simulation · maths'),
  ('PhET: Build a Fraction', 'phet', jsonb_build_object('slug','build-a-fraction'), 'PhET simulation · maths'),
  ('PhET: Fractions: Intro', 'phet', jsonb_build_object('slug','fractions-intro'), 'PhET simulation · maths'),
  ('PhET: Equality Explorer', 'phet', jsonb_build_object('slug','equality-explorer'), 'PhET simulation · maths'),
  ('PhET: Ratio and Proportion', 'phet', jsonb_build_object('slug','ratio-and-proportion'), 'PhET simulation · maths'),
  ('PhET: Graphing Lines', 'phet', jsonb_build_object('slug','graphing-lines'), 'PhET simulation · maths'),
  ('PhET: Forces and Motion: Basics', 'phet', jsonb_build_object('slug','forces-and-motion-basics'), 'PhET simulation · science'),
  ('PhET: Friction', 'phet', jsonb_build_object('slug','friction'), 'PhET simulation · science'),
  ('PhET: Balancing Act', 'phet', jsonb_build_object('slug','balancing-act'), 'PhET simulation · science'),
  ('PhET: Density', 'phet', jsonb_build_object('slug','density'), 'PhET simulation · science'),
  ('PhET: Under Pressure', 'phet', jsonb_build_object('slug','under-pressure'), 'PhET simulation · science'),
  ('PhET: States of Matter: Basics', 'phet', jsonb_build_object('slug','states-of-matter-basics'), 'PhET simulation · science'),
  ('PhET: Circuit Construction Kit: DC', 'phet', jsonb_build_object('slug','circuit-construction-kit-dc'), 'PhET simulation · science'),
  ('PhET: Waves Intro', 'phet', jsonb_build_object('slug','waves-intro'), 'PhET simulation · science'),
  ('PhET: Energy Skate Park: Basics', 'phet', jsonb_build_object('slug','energy-skate-park-basics'), 'PhET simulation · science'),
  ('PhET: Gravity and Orbits', 'phet', jsonb_build_object('slug','gravity-and-orbits'), 'PhET simulation · science'),
  ('PhET: Geometric Optics: Basics', 'phet', jsonb_build_object('slug','geometric-optics-basics'), 'PhET simulation · science')
) as v(title, kind, params, note)
where not exists (select 1 from public.visuals x where x.kind = 'phet' and x.params->>'slug' = v.params->>'slug');
