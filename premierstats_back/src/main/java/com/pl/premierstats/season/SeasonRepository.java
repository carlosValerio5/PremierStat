package com.pl.premierstats.season;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SeasonRepository extends JpaRepository<Season, String> {

    Optional<Season> findFirstByCurrentTrue();

    List<Season> findAllByOrderByCodeDesc();
}
