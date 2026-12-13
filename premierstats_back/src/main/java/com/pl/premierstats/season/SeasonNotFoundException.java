package com.pl.premierstats.season;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Se lanza cuando una petición pide una temporada que no existe; la API responde 404.
 */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class SeasonNotFoundException extends RuntimeException {

    public SeasonNotFoundException(String season) {
        super("No season \"" + season + "\". Use one of the codes from /api/v1/season, e.g. 2023-24.");
    }
}
