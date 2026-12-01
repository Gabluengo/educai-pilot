-- Temario del piloto: Química 2º Bachillerato (LOMLOE, RD 243/2022), PAU Madrid.
-- Redactado de memoria: cotejar con el modelo de examen de Madrid antes de usar.
with sistema as (insert into public.nodos_temario (nivel, slug, nombre) values ('sistema','espanol','Sistema español') returning id),
curso as (insert into public.nodos_temario (parent_id, nivel, slug, nombre) select id,'curso','2-bachillerato','2º Bachillerato' from sistema returning id),
asig as (insert into public.nodos_temario (parent_id, nivel, slug, nombre) select id,'asignatura','quimica-2bach-es','Química' from curso returning id),
bA as (insert into public.nodos_temario (parent_id, nivel, slug, nombre, orden) select id,'bloque','enlace-quimico-y-estructura-de-la-materia','A. Enlace químico y estructura de la materia',1 from asig returning id),
bB as (insert into public.nodos_temario (parent_id, nivel, slug, nombre, orden) select id,'bloque','reacciones-quimicas','B. Reacciones químicas',2 from asig returning id),
bC as (insert into public.nodos_temario (parent_id, nivel, slug, nombre, orden) select id,'bloque','quimica-organica','C. Química orgánica',3 from asig returning id)
insert into public.nodos_temario (parent_id, nivel, slug, nombre, numero, orden)
select id,'tema','estructura-atomica','1. Estructura atómica',1,1 from bA
union all
select id,'tema','tabla-periodica','2. Tabla periódica',2,2 from bA
union all
select id,'tema','enlace-quimico','3. Enlace químico',3,3 from bA
union all
select id,'tema','termodinamica-quimica','4. Termodinámica química',4,4 from bB
union all
select id,'tema','cinetica-quimica','5. Cinética química',5,5 from bB
union all
select id,'tema','equilibrio-quimico','6. Equilibrio químico',6,6 from bB
union all
select id,'tema','equilibrios-de-solubilidad','7. Equilibrios de solubilidad',7,7 from bB
union all
select id,'tema','acidos-y-bases','8. Ácidos y bases',8,8 from bB
union all
select id,'tema','reacciones-redox','9. Reacciones redox',9,9 from bB
union all
select id,'tema','formulacion-e-isomeria','10. Formulación e isomería',10,10 from bC
union all
select id,'tema','reactividad-organica','11. Reactividad orgánica',11,11 from bC
union all
select id,'tema','polimeros','12. Polímeros',12,12 from bC;
