package com.shatyr.repository.spec;

import com.shatyr.entity.User;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

public final class UserSpecifications {
    private UserSpecifications() {}

    public static Specification<User> nameContains(String value) {
        return (root, query, cb) -> cb.like(cb.lower(root.get("name")), "%" + value.toLowerCase() + "%");
    }

    public static Specification<User> emailContains(String value) {
        return (root, query, cb) -> cb.like(cb.lower(root.get("email")), "%" + value.toLowerCase() + "%");
    }

    public static Specification<User> companyNameContains(String value) {
        return (root, query, cb) -> cb.like(
                cb.lower(root.join("company", JoinType.INNER).get("name")),
                "%" + value.toLowerCase() + "%"
        );
    }
}

