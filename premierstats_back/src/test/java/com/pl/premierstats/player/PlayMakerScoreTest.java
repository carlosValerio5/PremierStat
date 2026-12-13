package com.pl.premierstats.player;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class PlayMakerScoreTest {

    private static Player player(Double zXag, Double zAssists, Double zProgressivePasses, Double zCreativity) {
        Player player = new Player("Test");
        player.setzXag(zXag);
        player.setzAssists(zAssists);
        player.setzProgressivePasses(zProgressivePasses);
        player.setzCreativity(zCreativity);
        return player;
    }

    @Test
    void fbrefSeasonsUseProgressivePasses() {
        //0.3 * 1 + 0.4 * 2 + 0.3 * 1, creativity ignored
        assertEquals(1.4, PlayerService.playMakerScore(player(1.0, 1.0, 2.0, 9.0)), 1e-9);
    }

    @Test
    void fplSeasonsFallBackToCreativity() {
        //No progressive passes in FPL data: creativity takes their 40% weight
        assertEquals(1.4, PlayerService.playMakerScore(player(1.0, 1.0, null, 2.0)), 1e-9);
    }

    @Test
    void missingStatsCountAsZero() {
        assertEquals(0.0, PlayerService.playMakerScore(player(null, null, null, null)), 1e-9);
    }

    @Test
    void perNinetyKeepsMissingStatsMissing() {
        assertNull(PlayerCompareMapper.perNinety(null, 10.0));
        assertEquals(0.0, PlayerCompareMapper.perNinety(5, 0.0));
        assertEquals(0.5, PlayerCompareMapper.perNinety(5, 10.0));
        assertNull(PlayerCompareMapper.ratio(5, null));
    }
}
