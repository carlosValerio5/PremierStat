package com.pl.premierstats.team;

import com.pl.premierstats.player.PlayerCompareMapper;

import java.util.function.Function;


/**
 * Mapper que actua como clase funcional para convertir de <code>Team</code> a <code>TeamCompareDTO</code>.
 */
public class TeamCompareMapper implements Function<Team, TeamCompareDTO> {

    @Override
    public TeamCompareDTO apply(Team team) {
        // complete ninety minutes played, should be 38 for teams
        Float ninetys = team.getNinetys();

        String teamName = team.getName();
        Float age = team.getAge();

        //General stats
        Integer goals = team.getGls();
        Integer assists = team.getAst();
        Integer penaltyKicks = team.getPk();
        Integer cardYellow = team.getCrdy();
        Integer cardRed = team.getCrdr();
        Float expectedGoals = team.getXg();
        Float nonPenaltyXG = team.getNpxg();
        Float expectedAssistedGls = team.getXag();

        //Progression
        Long progressiveCarries = team.getPrgc();
        Long progressivePasses = team.getPrgp();

        //Stats per 90
        Double glsPerNinety = PlayerCompareMapper.perNinety(goals, ninetys);
        Double assistsPerNinety = PlayerCompareMapper.perNinety(assists, ninetys);
        Double xGPerNinety = PlayerCompareMapper.perNinety(expectedGoals, ninetys);
        Double npxgPerNinety = PlayerCompareMapper.perNinety(nonPenaltyXG, ninetys);
        Double xagPerNinety = PlayerCompareMapper.perNinety(expectedAssistedGls, ninetys);

        //Efficiency
        Double efficiencyGls = PlayerCompareMapper.ratio(goals, expectedGoals);
        Double efficiencyAst = PlayerCompareMapper.ratio(assists, expectedAssistedGls);

        //Creating instance of TeamCompareDto and returning eat
        return new TeamCompareDTO(
                teamName,
                age,
                goals,
                assists,
                penaltyKicks,
                cardYellow,
                cardRed,
                expectedGoals,
                nonPenaltyXG,
                expectedAssistedGls,
                progressiveCarries,
                progressivePasses,
                glsPerNinety,
                assistsPerNinety,
                xGPerNinety,
                npxgPerNinety,
                xagPerNinety,
                efficiencyGls,
                efficiencyAst);
    }
}
