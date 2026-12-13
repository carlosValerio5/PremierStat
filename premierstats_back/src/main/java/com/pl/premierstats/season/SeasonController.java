package com.pl.premierstats.season;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Lista las temporadas disponibles, cuál es la actual y cuándo se actualizó por última vez.
 */
@RestController
@RequestMapping(path = "api/v1/season")
public class SeasonController {

    private final SeasonService seasonService;

    public SeasonController(SeasonService seasonService) {
        this.seasonService = seasonService;
    }

    @GetMapping
    public List<Season> getSeasons() {
        return seasonService.getSeasons();
    }
}
