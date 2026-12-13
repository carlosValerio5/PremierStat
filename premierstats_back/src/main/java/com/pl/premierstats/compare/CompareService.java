package com.pl.premierstats.compare;

import com.pl.premierstats.player.Player;
import com.pl.premierstats.player.PlayerCompareDTO;
import com.pl.premierstats.player.PlayerCompareMapper;
import com.pl.premierstats.player.PlayerRepository;
import com.pl.premierstats.team.Team;
import com.pl.premierstats.team.TeamCompareDTO;
import com.pl.premierstats.team.TeamCompareMapper;
import com.pl.premierstats.team.TeamRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class CompareService {

    private PlayerRepository playerRepository;
    private TeamRepository teamRepository;

    /**
     * Constructor para la clase <code>CompareService</code>, inyecta <code>playerRepository</code> y
     * <code>teamRepository</code>.
     *
     * @param playerRepository
     * @param teamRepository
     */
    @Autowired
    public CompareService(PlayerRepository playerRepository, TeamRepository teamRepository) {
        this.playerRepository = playerRepository;
        this.teamRepository = teamRepository;
    }

    /**
     * Busca jugadores y los transforma a la clase tipo PlayerCompareDTO.
     * <br/>
     * Esta funcion recibe nombres de jugadores en forma de una lista e intenta recuperarlos
     * de la base de datos. Cada nombre se resuelve primero por coincidencia exacta (ignorando
     * mayúsculas y minúsculas); solo si no existe se acepta un nombre parcial, y únicamente
     * cuando coincide con un solo jugador. Si se encuentra el jugador este será "mapeado" a
     * la clase PlayerCompareDTO para solo regresar los datos necesarios para la comparación.
     *
     * @param playerNames
     * @return <code>List&ltPlayerCompareDTO&gt</code>
     * @throws PlayerNotFoundException Si algún nombre no coincide con ningún jugador o es ambiguo.
     */
    public List<PlayerCompareDTO> comparePlayers(String season, List<String> playerNames) throws PlayerNotFoundException{

        //list of comparable players
        List<PlayerCompareDTO> compareDTOs = new ArrayList<>();

        //instance of mapper to convert from player to playerCompare
        PlayerCompareMapper playerCompareMapper = new PlayerCompareMapper();


        for (String name : playerNames) {
            Player player = resolveByName(name, "player",
                    exact -> playerRepository.findBySeasonAndNameIgnoreCase(season, exact),
                    partial -> playerRepository.findTop5BySeasonAndNameContainingIgnoreCaseOrderByNameAsc(season, partial),
                    Player::getName,
                    PlayerNotFoundException::new);

            compareDTOs.add(playerCompareMapper.apply(player));
        }

        return compareDTOs;
    }

    /**
     * Compara equipos y los mapea a la clase <code>TeamCompareDTO</code>.
     * <br/>
     *
     * Busca a equipos que coincidan con los nombres proporcionados a la función.
     * Si se encuentran coincidencias los objetos de la Clase <code>Team</code> se
     * transforman a instancias de la clase <code>TeamCompareDTO</code>.
     * @param teamNames
     * @return <code>List&ltTeamCompareDTO&gt</code>
     * Al igual que con los jugadores, primero se busca una coincidencia exacta y solo se acepta
     * un nombre parcial cuando coincide con un único equipo.
     * @throws TeamNotFoundException Si algún nombre no coincide con ningún equipo o es ambiguo.
     */
    public List<TeamCompareDTO> compareTeams(String season, List<String> teamNames) throws TeamNotFoundException{

        //List of comparable teams
        List<TeamCompareDTO> compareDTOs = new ArrayList<>();

        TeamCompareMapper teamCompareMapper = new TeamCompareMapper();

        for (String name : teamNames) {
            Team team = resolveByName(name, "team",
                    exact -> teamRepository.findBySeasonAndNameIgnoreCase(season, exact),
                    partial -> teamRepository.findTop5BySeasonAndNameContainingIgnoreCaseOrderByNameAsc(season, partial),
                    Team::getName,
                    TeamNotFoundException::new);

            compareDTOs.add(teamCompareMapper.apply(team));
        }

        return compareDTOs;
    }

    /**
     * Resuelve un nombre a una sola entidad.
     * <ol>
     *     <li>Coincidencia exacta ignorando mayúsculas y minúsculas: si hay exactamente una, se usa.</li>
     *     <li>Si no hay coincidencia exacta, se busca por subcadena y solo se acepta si hay un único resultado.</li>
     *     <li>Si no hay resultados, o hay varios (nombre ambiguo), se lanza la excepción con un mensaje claro.</li>
     * </ol>
     */
    private static <T, E extends Exception> T resolveByName(String rawName,
                                                            String kind,
                                                            Function<String, List<T>> exactLookup,
                                                            Function<String, List<T>> partialLookup,
                                                            Function<T, String> nameOf,
                                                            Function<String, E> notFound) throws E {
        String name = rawName == null ? "" : rawName.trim();
        if (name.isEmpty()) {
            throw notFound.apply("The " + kind + " name must not be empty.");
        }

        List<T> exact = exactLookup.apply(name);
        if (exact.size() == 1) {
            return exact.get(0);
        }

        List<T> candidates = exact.isEmpty() ? partialLookup.apply(name) : exact;
        if (candidates.isEmpty()) {
            throw notFound.apply("No " + kind + " found matching \"" + name + "\".");
        }
        if (candidates.size() > 1) {
            String names = candidates.stream().map(nameOf).collect(Collectors.joining(", "));
            throw notFound.apply("The " + kind + " name \"" + name + "\" is ambiguous; it matches "
                    + names + (candidates.size() >= 5 ? " and possibly more" : "")
                    + ". Use the full name.");
        }
        return candidates.get(0);
    }
}
