package com.pl.premierstats.season;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;

/**
 * Entidad para la tabla <code>csvs.season</code>.
 * <br/>
 * Cada jugador, equipo y partido pertenece a una temporada. La temporada marcada como
 * <code>current</code> es la que la API usa cuando una petición no indica temporada.
 * El job de ingesta (DataScraping/ingest) actualiza <code>gameweek</code> y <code>lastUpdated</code>.
 */
@Entity
@Table(name = "season", schema = "csvs")
public class Season {

    @Id
    private String code;
    private String label;
    private String source;

    @Column(name = "is_current")
    private boolean current;

    private Integer gameweek;

    @Column(name = "last_updated")
    private OffsetDateTime lastUpdated;

    public Season() {
    }

    public String getCode() {
        return code;
    }

    public String getLabel() {
        return label;
    }

    public String getSource() {
        return source;
    }

    public boolean isCurrent() {
        return current;
    }

    public Integer getGameweek() {
        return gameweek;
    }

    public OffsetDateTime getLastUpdated() {
        return lastUpdated;
    }
}
