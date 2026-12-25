package com.ecommerce.service;

import com.ecommerce.dto.CustomerSummaryDTO;
import com.ecommerce.dto.OrderDTO;
import com.ecommerce.dto.PasswordChangeRequest;
import com.ecommerce.dto.UserProfileDTO;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.User;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.UserRepository;
import com.ecommerce.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrderService orderService;

    private User getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        return userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userDetails.getId()));
    }

    public UserProfileDTO getCurrentProfile() {
        return mapToProfileDTO(getAuthenticatedUser());
    }

    @Transactional
    public UserProfileDTO updateCurrentProfile(UserProfileDTO dto) {
        User user = getAuthenticatedUser();
        if (dto.getEmail() != null && !dto.getEmail().isBlank() && !dto.getEmail().equalsIgnoreCase(user.getEmail())) {
            if (Boolean.TRUE.equals(userRepository.existsByEmail(dto.getEmail()))) {
                throw new IllegalArgumentException("Email is already in use");
            }
            user.setEmail(dto.getEmail().trim());
        }
        if (dto.getFullName() != null) user.setFullName(dto.getFullName().trim());
        if (dto.getPhone() != null) user.setPhone(dto.getPhone().trim());
        if (dto.getAddress() != null) user.setAddress(dto.getAddress().trim());
        if (dto.getCity() != null) user.setCity(dto.getCity().trim());
        if (dto.getPostalCode() != null) user.setPostalCode(dto.getPostalCode().trim());
        if (dto.getCountry() != null) user.setCountry(dto.getCountry().trim());
        if (dto.getAvatarUrl() != null) user.setAvatarUrl(dto.getAvatarUrl().trim());

        return mapToProfileDTO(userRepository.save(user));
    }

    @Transactional
    public void changePassword(PasswordChangeRequest request) {
        User user = getAuthenticatedUser();
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    public List<CustomerSummaryDTO> getAllCustomers(String search) {
        String normalizedSearch = search == null || search.isBlank() ? null : search.trim().toLowerCase();
        return userRepository.findAll().stream()
                .filter(u -> normalizedSearch == null
                        || u.getUsername().toLowerCase().contains(normalizedSearch)
                        || u.getEmail().toLowerCase().contains(normalizedSearch)
                        || (u.getFullName() != null && u.getFullName().toLowerCase().contains(normalizedSearch)))
                .map(this::mapToCustomerSummary)
                .collect(Collectors.toList());
    }

    public CustomerSummaryDTO getCustomerById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return mapToCustomerSummary(user);
    }

    public List<OrderDTO> getCustomerOrders(Long id) {
        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("User", "id", id);
        }
        return orderService.getOrdersByUserId(id);
    }

    @Transactional
    public CustomerSummaryDTO toggleCustomerStatus(Long id, Boolean enabled) {
        User current = getAuthenticatedUser();
        if (current.getId().equals(id) && Boolean.FALSE.equals(enabled)) {
            throw new IllegalStateException("You cannot disable your own account");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        user.setEnabled(enabled != null ? enabled : !Boolean.TRUE.equals(user.getEnabled()));
        return mapToCustomerSummary(userRepository.save(user));
    }

    private UserProfileDTO mapToProfileDTO(User user) {
        UserProfileDTO dto = new UserProfileDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setPhone(user.getPhone());
        dto.setAddress(user.getAddress());
        dto.setCity(user.getCity());
        dto.setPostalCode(user.getPostalCode());
        dto.setCountry(user.getCountry());
        dto.setAvatarUrl(user.getAvatarUrl());
        dto.setEnabled(user.getEnabled());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setRoles(user.getRoles().stream().map(r -> r.getName().name()).collect(Collectors.toList()));
        return dto;
    }

    private CustomerSummaryDTO mapToCustomerSummary(User user) {
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        BigDecimal spending = orders.stream()
                .filter(o -> o.getStatus() != Order.OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        CustomerSummaryDTO dto = new CustomerSummaryDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setCity(user.getCity());
        dto.setCountry(user.getCountry());
        dto.setEnabled(user.getEnabled());
        dto.setTotalOrders((long) orders.size());
        dto.setTotalSpending(spending);
        dto.setRoles(user.getRoles().stream().map(r -> r.getName().name()).collect(Collectors.toList()));
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }
}
