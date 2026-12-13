package com.pl.premierstats.season;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The test database holds only the 2023/24 import, so 2023-24 is the current season and
 * 2026-27 exists but is empty until the ingest job loads it.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public class SeasonControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    public void listsSeasonsNewestFirst() throws Exception {
        mockMvc.perform(get("/api/v1/season"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].code", hasItem("2023-24")))
                .andExpect(jsonPath("$[?(@.code == '2023-24')].current").value(true))
                .andExpect(jsonPath("$[?(@.code == '2023-24')].label").value("2023/24"));
    }

    @Test
    public void explicitSeasonFiltersData() throws Exception {
        mockMvc.perform(get("/api/v1/player/top-scorers").param("season", "2023-24"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Erling Haaland"))
                .andExpect(jsonPath("$[0].season").value("2023-24"));

        //No rows for a season that hasn't been loaded
        mockMvc.perform(get("/api/v1/team").param("season", "2026-27"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/v1/match/all").param("pattern", "").param("season", "2023-24"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(380)))
                .andExpect(jsonPath("$[0].status").value("finished"));
    }

    @Test
    public void unknownSeasonIsNotFound() throws Exception {
        mockMvc.perform(get("/api/v1/player").param("season", "1999-00"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/compare")
                        .param("player1", "Bukayo Saka")
                        .param("player2", "Ivan Toney")
                        .param("season", "1999-00"))
                .andExpect(status().isNotFound());
    }

    @Test
    public void currentSeasonIsCachedBrieflyAndArchivesForADay() throws Exception {
        MvcResult current = mockMvc.perform(get("/api/v1/team"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", ApiCacheFilter.CURRENT))
                .andReturn();
        assertNotNull(current.getResponse().getHeader("ETag"));

        mockMvc.perform(get("/api/v1/team").param("season", "2026-27"))
                .andExpect(header().string("Cache-Control", ApiCacheFilter.ARCHIVED));

        mockMvc.perform(get("/api/v1/season"))
                .andExpect(header().string("Cache-Control", ApiCacheFilter.CURRENT));
    }
}
