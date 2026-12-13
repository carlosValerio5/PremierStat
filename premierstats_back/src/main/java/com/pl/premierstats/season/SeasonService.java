package com.pl.premierstats.season;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SeasonService {

    private final SeasonRepository seasonRepository;

    public SeasonService(SeasonRepository seasonRepository) {
        this.seasonRepository = seasonRepository;
    }

    public List<Season> getSeasons() {
        return seasonRepository.findAllByOrderByCodeDesc();
    }

    /** The season the ingest job last marked as current, or the newest one if none is marked. */
    public String currentSeason() {
        return seasonRepository.findFirstByCurrentTrue()
                .or(() -> getSeasons().stream().findFirst())
                .map(Season::getCode)
                .orElseThrow(() -> new IllegalStateException("The csvs.season table is empty."));
    }

    /**
     * Resuelve el parámetro <code>season</code> de una petición: vacío significa la temporada actual.
     *
     * @throws SeasonNotFoundException si la temporada no existe
     */
    public String resolve(String requested) {
        if (requested == null || requested.isBlank()) {
            return currentSeason();
        }
        String code = requested.trim();
        if (!seasonRepository.existsById(code)) {
            throw new SeasonNotFoundException(code);
        }
        return code;
    }
}
