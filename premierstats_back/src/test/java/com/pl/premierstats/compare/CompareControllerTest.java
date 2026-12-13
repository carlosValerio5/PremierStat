package com.pl.premierstats.compare;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public class CompareControllerTest {


    @Autowired
    private MockMvc mockMvc;


    @Test
    public void comparePlayerTest() throws Exception {

        //Exact name plus a unique partial name ("Toney" only matches Ivan Toney)
        mockMvc.perform(get("/api/v1/compare")
                .param("player1", "Bukayo Saka")
                .param("player2", "Toney"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].playerName").value("Bukayo Saka"))
                .andExpect(jsonPath("$[1].playerName").value("Ivan Toney"));

        //"Saka" alone also matches Aaron Wan-Bissaka, so it is ambiguous
        mockMvc.perform(get("/api/v1/compare")
                .param("player1", "Saka")
                .param("player2", "Toney"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(allOf(
                        containsString("Aaron Wan-Bissaka"),
                        containsString("Bukayo Saka"))));

        //First player should not exist
        mockMvc.perform(get("/api/v1/compare")
                .param("player1", "fasdfasf")
                .param("player2", "Ivan Toney"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(containsString("fasdfasf")));
    }

    @Test
    public void exactPlayerNameWinsOverSubstringMatch() throws Exception {

        //"Rodri" is also a substring of "Jay Rodriguez", "Rodrigo Muniz", ...
        mockMvc.perform(get("/api/v1/compare")
                        .param("player1", "Declan Rice")
                        .param("player2", "Rodri"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].playerName").value("Declan Rice"))
                .andExpect(jsonPath("$[1].playerName").value("Rodri"))
                .andExpect(jsonPath("$[1].teamName").value("Manchester-City"));

        //Exact match ignores case
        mockMvc.perform(get("/api/v1/compare")
                        .param("player1", "rodri")
                        .param("player2", "JAY RODRIGUEZ"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].playerName").value("Rodri"))
                .andExpect(jsonPath("$[1].playerName").value("Jay Rodriguez"))
                .andExpect(jsonPath("$[1].teamName").value("Burnley"));
    }

    @Test
    public void ambiguousPartialPlayerNameIsNotFound() throws Exception {

        //"Rodrig" matches Jay Rodriguez, Rodrigo Bentancur, Rodrigo Muniz, ...
        mockMvc.perform(get("/api/v1/compare")
                        .param("player1", "Rodrig")
                        .param("player2", "Declan Rice"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(allOf(
                        containsString("ambiguous"),
                        containsString("Jay Rodriguez"),
                        containsString("Rodrigo Muniz"))));
    }

    @Test
    public void compareTeamTest() throws Exception {

        mockMvc.perform(get("/api/v1/compare")
                        .param("team1", "Ars")
                        .param("team2", "Tottenham"))
                .andExpect(status().isOk());

        //First team should not exist
        mockMvc.perform(get("/api/v1/compare")
                        .param("team1", "fasdfasf")
                        .param("team2", "Arsenal"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(containsString("fasdfasf")));

    }

    @Test
    public void exactTeamNameIgnoresCase() throws Exception {

        mockMvc.perform(get("/api/v1/compare")
                        .param("team1", "manchester-city")
                        .param("team2", "MANCHESTER-UNITED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Manchester-City"))
                .andExpect(jsonPath("$[1].name").value("Manchester-United"));
    }

    @Test
    public void ambiguousPartialTeamNameIsNotFound() throws Exception {

        //"Manchester" matches both Manchester-City and Manchester-United
        mockMvc.perform(get("/api/v1/compare")
                        .param("team1", "Manchester")
                        .param("team2", "Arsenal"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(allOf(
                        containsString("ambiguous"),
                        containsString("Manchester-City"),
                        containsString("Manchester-United"))));
    }

}
