package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.demo.Entity.Company;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    boolean existsByName(String name);
}