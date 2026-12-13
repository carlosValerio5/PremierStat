package com.pl.premierstats.player;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Clase que conecta la base de datos con la entidad Player
 */
@Repository
public interface PlayerRepository extends JpaRepository<Player, String> {
    /**
     * Busca un jugador por su nombre y lo borra si está presente.
     * @param playerName
     */
    void deleteByName(String playerName);

    /**
     * Busca a un jugador por su nombre
     *
     * @param playerName
     * @return <code>Optional&ltPlayer&gt</code>
     */
    //Optional is used to handle cases where the player might not be found in the database
    //Note: The parameter must exactly match the players name, it will not match if name is not complete
    Optional<Player> findByName(String playerName);

    /**
     * Busca al top 5 de jugadores con más goles y los ordena de forma descendente.
     *
     * @return <code>List&ltPlayer&gt</code>
     */
    List<Player> findTop5ByOrderByGlsDesc();

    /**
     * Busca jugadores cuyo nombre sea exactamente igual al proporcionado, ignorando mayúsculas y minúsculas.
     *
     * @param name nombre completo del jugador
     * @return <code>List&ltPlayer&gt</code> vacía si no hay coincidencia exacta
     */
    List<Player> findByNameIgnoreCase(String name);

    /**
     * Busca hasta 5 jugadores cuyo nombre contenga la cadena proporcionada, ignorando mayúsculas y
     * minúsculas, ordenados alfabéticamente. Se usa como respaldo cuando no hay coincidencia exacta,
     * para detectar si un nombre parcial es único o ambiguo.
     *
     * @param name nombre parcial del jugador
     * @return <code>List&ltPlayer&gt</code>
     */
    List<Player> findTop5ByNameContainingIgnoreCaseOrderByNameAsc(String name);
}
