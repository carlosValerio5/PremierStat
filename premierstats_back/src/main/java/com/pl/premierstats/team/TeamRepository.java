package com.pl.premierstats.team;

import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Clase repository que conecta la base de datos con la clase Team
 */
public interface TeamRepository extends JpaRepository<Team, Long> {

    /**
     * Todos los equipos de una temporada.
     *
     * @param season código de temporada, ej. "2023-24"
     * @return <code>List&ltTeam&gt</code>
     */
    List<Team> findBySeason(String season);

    /**
     * Borra un equipo por su nombre en todas las temporadas (usado para limpiar datos de prueba).
     * <br/>
     * Es una operacón transaccional, para asegurar la integridad de los datos.
     *
     * @param name String
     */
    @Transactional
    void deleteByName(String name);

    /**
     * Encuentra un equipo por su nombre dentro de una temporada.
     * <br/>
     * Si no se encuentra la instancia de Optional no contendrá nada.
     *
     * @param teamName String
     * @return <code>Optional&ltTeam&gt</code>
     */
    Optional<Team> findBySeasonAndName(String season, String teamName);

    /**
     * Busca equipos cuyo nombre sea exactamente igual al proporcionado, ignorando mayúsculas y minúsculas.
     *
     * @param teamName String
     * @return <code>List&ltTeam&gt</code> vacía si no hay coincidencia exacta
     */
    List<Team> findBySeasonAndNameIgnoreCase(String season, String teamName);

    /**
     * Busca hasta 5 equipos cuyo nombre contenga la cadena proporcionada, ignorando mayúsculas y
     * minúsculas, ordenados alfabéticamente. Se usa como respaldo cuando no hay coincidencia exacta,
     * para detectar si un nombre parcial es único o ambiguo.
     *
     * @param teamName String
     * @return <code>List&ltTeam&gt</code>
     */
    List<Team> findTop5BySeasonAndNameContainingIgnoreCaseOrderByNameAsc(String season, String teamName);
}
