package com.pl.premierstats.player;

import java.util.function.Function;

/**
 * Mapper que actúa como una función para convertir de Player a PlayerCompareDTO
 * <br/>
 * Implementa la interfaz Function la cual cuenta con el método apply que acepta un
 * parámetro y produce un resultado.
 */
public class PlayerCompareMapper implements Function<Player, PlayerCompareDTO> {
    /**
     *
     * Convierte una instancia de la clase <code>Player</code> a una de la clase <code>PlayerCompareDTO</code>.
     * <br/>
     * Toma como parámetro una instancia de la clase Player y realiza todos los cálculos para
     * popular los campos de la clase PlayerCompareDTO y así poder mostrar datos útiles para comparar dos jugadores.
     *
     * @param player Instancia de la clase Player
     * @return <code>PlayerCompareDTO</code>
     */
    @Override
    public PlayerCompareDTO apply(Player player) {

        Double ninetys = player.getNinetys();

        //Player info
        String playerName = player.getName();
        String teamName = player.getTeam();
        String nation = player.getNation();
        String position = player.getPos();
        Integer age = player.getAge();


        //Statistics
        Integer minutesPlayed = player.getMP();
        Double xg = player.getXg(); //expected goals
        Double npxg = player.getNpxg(); //non-penalty expected goals
        Integer gls = player.getGls();
        Integer ast = player.getAst();
        Double xag = player.getXag(); //expected assist goals

        //Stats per 90 minutes
        Double glsPerNinety = perNinety(gls, ninetys);
        Double astPerNinety = perNinety(ast, ninetys);
        Double xagPerNinety = perNinety(xag, ninetys);
        Double xgPerNinety = perNinety(xg, ninetys);
        Double npxgPerNinety = perNinety(npxg, ninetys);

        //Progression
        Integer progressiveCarries = player.getPrgc(); //Progression carries
        Integer progressivePasses = player.getPrgp(); //Progression passes


        //Progression per 90 minutes
        Double progressiveCarriesPerNinety = perNinety(progressiveCarries, ninetys);
        Double progressivePassesPerNinety = perNinety(progressivePasses, ninetys);

        //Efficiency stats
        Double goalEfficiency = ratio(gls, xg);
        Double assistEfficiency = ratio(ast, xag);

        return new PlayerCompareDTO(
                playerName,
                teamName,
                nation,
                position,
                age,
                minutesPlayed,
                xg,
                npxg,
                gls,
                ast,
                xag,
                glsPerNinety,
                astPerNinety,
                xagPerNinety,
                xgPerNinety,
                npxgPerNinety,
                progressiveCarries,
                progressivePasses,
                progressiveCarriesPerNinety,
                progressivePassesPerNinety,
                goalEfficiency,
                assistEfficiency
        );
    }

    /** value per 90 minutes; null when the season has no such stat, 0 for players without minutes. */
    public static Double perNinety(Number value, Number ninetys) {
        if (value == null) return null;
        if (ninetys == null || ninetys.doubleValue() == 0.0) return 0.0;
        return value.doubleValue() / ninetys.doubleValue();
    }

    /** actual / expected; null when either is missing, 0 when nothing was expected. */
    public static Double ratio(Number actual, Number expected) {
        if (actual == null || expected == null) return null;
        if (expected.doubleValue() == 0.0) return 0.0;
        return actual.doubleValue() / expected.doubleValue();
    }
}
