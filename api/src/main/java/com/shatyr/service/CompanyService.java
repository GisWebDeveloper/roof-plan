package com.shatyr.service;

import com.shatyr.entity.Company;
import com.shatyr.repository.CompanyRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;

    public CompanyService(CompanyRepository companyRepository) {
        this.companyRepository = companyRepository;
    }

    public Optional<Company> findById(Long id) {
        return companyRepository.findById(id);
    }

    public List<Company> findAll() {
        return companyRepository.findAll();
    }

    public Page<Company> findAll(Pageable pageable) {
        return companyRepository.findAll(pageable);
    }

    @Transactional
    public Company findOrCreateCompany(String name, String address) {
        return companyRepository.findByName(name)
                .orElseGet(() -> {
                    Company company = new Company(null, name, address);
                    return companyRepository.save(company);
                });
    }

    @Transactional
    public Company create(Company company) {
        return companyRepository.save(company);
    }

    @Transactional
    public Company update(Long id, String name, String address) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Company not found"));
        company.setName(name);
        company.setAddress(address);
        return companyRepository.save(company);
    }

    @Transactional
    public void delete(Long id) {
        companyRepository.deleteById(id);
    }
}
