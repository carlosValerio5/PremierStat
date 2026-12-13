package com.pl.premierstats.season;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Cache headers for API reads.
 * <br/>
 * The current season changes several times a day, so browsers may reuse it for a minute and then
 * revalidate (the ETag filter makes an unchanged answer a cheap 304). Past seasons never change.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class ApiCacheFilter extends OncePerRequestFilter {

    static final String CURRENT = "public, max-age=60";
    static final String ARCHIVED = "public, max-age=86400";

    private final SeasonService seasonService;

    public ApiCacheFilter(SeasonService seasonService) {
        this.seasonService = seasonService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"GET".equals(request.getMethod()) || !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String season = request.getParameter("season");
        boolean archived = season != null && !season.isBlank()
                && !request.getRequestURI().startsWith("/api/v1/season")
                && !season.trim().equals(seasonService.currentSeason());
        response.setHeader("Cache-Control", archived ? ARCHIVED : CURRENT);
        chain.doFilter(request, response);
    }
}
