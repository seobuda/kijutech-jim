-- Deja la base del hito 30 (pasos 5 y 6) como la espera la v0.29, sin perder lo apuntado después de actualizar.
-- Cómo se usa: docs/publicar.md. Con el ente parado y la copia hecha.
-- Lo compartido se queda en cada persona, con lo último que había en común; los planes se deshacen y sus herramientas quedan fijadas.
\set ON_ERROR_STOP on
begin;
do $$ begin
  if (select max(paso) from esquema) <> 6 then raise exception 'La base no está en el paso 6: no se toca'; end if;
end $$;
update inventos i set spec = j.spec, estado = j.estado, icono = j.icono, resumen = j.resumen
  from juntos j join juntos_gente g on g.junto_id = j.id
  where i.junto = j.id and i.persona_id = g.persona_id and not j.cerrado and j.gente @> jsonb_build_array(jsonb_build_object('id', g.miembro));
update inventos set fijado = true where plan is not null or junto is not null; -- la v0.29 borra las que no lo están al pasar de 60
drop table juntos_gente, juntos;
alter table inventos drop constraint inventos_persona_id_plan_fkey;
alter table inventos drop column junto, drop column junto_version, drop column envios, drop column plan, drop column en_plan, drop column conecta;
drop table planes;
delete from esquema where paso > 4;
commit;
