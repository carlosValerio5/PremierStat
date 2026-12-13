package com.pl.premierstats.compare;

import com.pl.premierstats.player.PlayerCompareDTO;
import com.pl.premierstats.season.SeasonNotFoundException;
import com.pl.premierstats.season.SeasonService;
import com.pl.premierstats.team.TeamCompareDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins="http://localhost:5173")
@RestController
@RequestMapping(path="api/v1/compare")
public class CompareController {

    private final CompareService compareService;
    private final SeasonService seasonService;

    /**
     * @param compareService
     *<br/>
     * Constructor para la clase CompareController
     * Este constructor inyecta automaticamente la dependencia
     * <b>CompareService</b>.
     */
    @Autowired
    public CompareController(CompareService compareService, SeasonService seasonService) {
        this.compareService = compareService;
        this.seasonService = seasonService;
    }


    /**
     *
     *
     * <p>
     * Endpoint para comparar dos jugadores, los parametros recibidos representan
     * los dos nombres de los jugadores a comaprar. Primero se busca el nombre exacto
     * (sin importar mayúsculas y minúsculas). Si no existe, se acepta un nombre incompleto
     * solo cuando coincide con un único jugador; si coincide con varios se responde 404
     * con un mensaje que lista los candidatos.
     * </p>
     *
     * @param player1
     * @param player2
     * @return <code>ResponseEntity&ltList&ltPlayerCompareDTO&gt&gt</code>
     *
     */
    @RequestMapping(method= RequestMethod.GET ,params={"player1", "player2"})
    public ResponseEntity<?> comparePlayer(@RequestParam String player1, @RequestParam String player2,
                                           @RequestParam(required = false) String season) {
        List<PlayerCompareDTO> comparablePlayers;

        try{
            comparablePlayers = compareService.comparePlayers(seasonService.resolve(season), Arrays.asList(player1, player2));
        }catch (PlayerNotFoundException | SeasonNotFoundException e){
            return notFound(e.getMessage());
        }catch (Exception e){
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }

        return new ResponseEntity<>(comparablePlayers, HttpStatus.OK);
    }

    /**
     *
     * Endpoint para comparar equipos.
     * Usa el metodo GET y recibe dos nombres de dos equipos.
     * Si el nombre no coincide completamente con un nombre de equipo en la base de datos, se
     * acepta un nombre parcial solo cuando coincide con un único equipo; si es ambiguo se
     * responde 404 con un mensaje que lista los candidatos.
     *
     * @param team1
     * @param team2
     * @return
     */
    @RequestMapping(method=RequestMethod.GET, params={"team1", "team2"})
    public ResponseEntity<?> compareTeam(@RequestParam String team1, @RequestParam String team2,
                                         @RequestParam(required = false) String season){
        List<TeamCompareDTO> comparableTeams;

        try{
            comparableTeams = compareService.compareTeams(seasonService.resolve(season), Arrays.asList(team1, team2));
        }catch (TeamNotFoundException | SeasonNotFoundException e){
            return notFound(e.getMessage());
        }catch (Exception e){
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }

        return new ResponseEntity<>(comparableTeams, HttpStatus.OK);
    }

    private static ResponseEntity<Map<String, String>> notFound(String message) {
        return new ResponseEntity<>(Map.of("message", message), HttpStatus.NOT_FOUND);
    }

}
