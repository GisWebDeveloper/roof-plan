package com.shatyr.service;

import com.shatyr.dto.UpdateUserByAdminRequest;
import com.shatyr.dto.UpdateUserRequest;
import com.shatyr.dto.UserResponse;
import com.shatyr.entity.Role;
import com.shatyr.entity.User;
import com.shatyr.repository.UserRepository;
import com.shatyr.repository.spec.UserSpecifications;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;
    private final RoleService roleService;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, RoleService roleService, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleService = roleService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // username может быть email или phone
        return userRepository.findByEmailOrPhone(username, username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
    }

    public User save(User user) {
        return userRepository.save(user);
    }

    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    public boolean existsByPhone(String phone) {
        return userRepository.existsByPhone(phone);
    }

    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public Optional<User> findByEmailOrPhone(String value) {
        return userRepository.findByEmailOrPhone(value, value);
    }

    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public Page<User> findAll(Pageable pageable) {
        return userRepository.findAll(pageable);
    }

    public Page<User> findAll(Pageable pageable, String name, String email, String companyName, String mode) {
        Specification<User> spec = null;

        if (name != null && !name.isBlank()) {
            spec = append(spec, UserSpecifications.nameContains(name), mode);
        }
        if (email != null && !email.isBlank()) {
            spec = append(spec, UserSpecifications.emailContains(email), mode);
        }
        if (companyName != null && !companyName.isBlank()) {
            spec = append(spec, UserSpecifications.companyNameContains(companyName), mode);
        }

        if (spec == null) {
            return userRepository.findAll(pageable);
        }
        return userRepository.findAll(spec, pageable);
    }

    private Specification<User> append(Specification<User> base, Specification<User> next, String mode) {
        if (base == null) return next;
        if ("OR".equalsIgnoreCase(mode)) return base.or(next);
        return base.and(next); // default AND
    }

    @Transactional
    public User updateOwnProfile(User currentUser, UpdateUserRequest request) {
        currentUser.setName(request.name());
        if (request.password() != null && !request.password().isEmpty()) {
            currentUser.setPassword(passwordEncoder.encode(request.password()));
        }
        return userRepository.save(currentUser);
    }

    @Transactional
    public User updateByOwner(User user, UpdateUserByAdminRequest request) {
        user.setName(request.name());
        user.setEmail(request.email());
        user.setPhone(request.phone());
        
        if (request.password() != null && !request.password().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        
        if (request.blocked() != null) {
            user.setBlocked(request.blocked());
        }
        
        return userRepository.save(user);
    }

    @Transactional
    public User updateByAdmin(Long userId, UpdateUserByAdminRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        user.setName(request.name());
        user.setEmail(request.email());
        user.setPhone(request.phone());
        
        if (request.password() != null && !request.password().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        
        if (request.blocked() != null) {
            user.setBlocked(request.blocked());
        }
        
        if (request.roleIds() != null && !request.roleIds().isEmpty()) {
            Set<Role> roles = request.roleIds().stream()
                    .map(roleId -> roleService.findById(roleId)
                            .orElseThrow(() -> new RuntimeException("Role not found: " + roleId)))
                    .collect(Collectors.toSet());
            user.setRoles(roles);
        }
        
        return userRepository.save(user);
    }

    @Transactional
    public void delete(Long id) {
        userRepository.deleteById(id);
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getCompany().getId(),
                user.getCompany().getName(),
                user.getBlocked(),
                user.getRoles().stream()
                        .map(role -> role.getName().name())
                        .collect(Collectors.toSet())
        );
    }
}
