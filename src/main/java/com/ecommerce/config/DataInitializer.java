package com.ecommerce.config;

import com.ecommerce.entity.Category;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.Role;
import com.ecommerce.entity.User;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.RoleRepository;
import com.ecommerce.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;

@Configuration
@Profile("dev")
@RequiredArgsConstructor
public class DataInitializer {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Value("${ecommerce.seed.enabled:false}")
    private boolean seedEnabled;

    @Value("${ecommerce.seed.admin-enabled:false}")
    private boolean adminEnabled;

    @Value("${ADMIN_USERNAME:}")
    private String adminUsername;

    @Value("${ADMIN_EMAIL:}")
    private String adminEmail;

    @Value("${ADMIN_PASSWORD:}")
    private String adminPassword;

    @Bean
    public CommandLineRunner initData(
            RoleRepository roleRepository,
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        return args -> {
            Role userRole = roleRepository.findByName(Role.RoleName.ROLE_USER)
                    .orElseGet(() -> roleRepository.save(createRole(Role.RoleName.ROLE_USER)));
            Role adminRole = roleRepository.findByName(Role.RoleName.ROLE_ADMIN)
                    .orElseGet(() -> roleRepository.save(createRole(Role.RoleName.ROLE_ADMIN)));

            if (seedEnabled) {
                seedCatalog(categoryRepository, productRepository);
            } else {
                logger.info("Demo catalog seed is disabled");
            }

            if (adminEnabled) {
                seedAdminUser(userRepository, passwordEncoder, userRole, adminRole);
            } else {
                logger.info("Demo admin seed is disabled");
            }
        };
    }

    private Role createRole(Role.RoleName roleName) {
        Role role = new Role();
        role.setName(roleName);
        return role;
    }

    private void seedCatalog(CategoryRepository categoryRepository, ProductRepository productRepository) {
        Category electronics = getOrCreateCategory(categoryRepository, "Electronics",
                "Gadgets, devices and computing products");
        Category books = getOrCreateCategory(categoryRepository, "Books",
                "Fiction and non-fiction reading");
        Category clothing = getOrCreateCategory(categoryRepository, "Clothing",
                "Comfortable everyday clothing");

        createProductIfMissing(productRepository, "Smartphone X",
                "A modern 5G smartphone with a vivid display and high-resolution camera.",
                "999.99", 50, electronics, "SKU-ELEC-001", "6110001000011",
                "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80");
        createProductIfMissing(productRepository, "Laptop Pro",
                "A powerful laptop designed for developers, creators and professionals.",
                "1499.99", 30, electronics, "SKU-ELEC-002", "6110001000028",
                "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80");
        createProductIfMissing(productRepository, "The Great Gatsby",
                "F. Scott Fitzgerald's classic novel of ambition, wealth and heartbreak.",
                "15.99", 100, books, "SKU-BOOK-001", "6110002000018",
                "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80");
        createProductIfMissing(productRepository, "Wireless Headphones",
                "Comfortable noise-isolating headphones with rich wireless audio.",
                "199.50", 5, electronics, "SKU-ELEC-003", "6110001000035",
                "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80");
        createProductIfMissing(productRepository, "Cotton T-Shirt",
                "A soft, breathable everyday cotton T-shirt.",
                "25.00", 200, clothing, "SKU-CLTH-001", "6110003000015",
                "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80");

        logger.info("Development demo catalog seed completed");
    }

    private Category getOrCreateCategory(CategoryRepository repository, String name, String description) {
        return repository.findByName(name).orElseGet(() -> {
            Category category = new Category();
            category.setName(name);
            category.setDescription(description);
            return repository.save(category);
        });
    }

    private void createProductIfMissing(ProductRepository repository, String name, String description,
            String price, int stock, Category category, String sku, String barcode, String imageUrl) {
        if (repository.findByNameIgnoreCase(name).isPresent()) {
            return;
        }

        Product product = new Product();
        product.setName(name);
        product.setDescription(description);
        product.setPrice(new BigDecimal(price));
        product.setStockQuantity(stock);
        product.setCategory(category);
        product.setSku(sku);
        product.setBarcode(barcode);
        product.setLowStockThreshold(10);
        product.setImageUrl(imageUrl);
        product.setAvailable(true);
        repository.save(product);
    }

    private void seedAdminUser(UserRepository userRepository, PasswordEncoder passwordEncoder,
            Role userRole, Role adminRole) {
        if (adminUsername.isBlank() || adminEmail.isBlank() || adminPassword.isBlank()) {
            logger.warn("Admin seed enabled but ADMIN_USERNAME, ADMIN_EMAIL or ADMIN_PASSWORD is missing");
            return;
        }

        User admin = userRepository.findByUsername(adminUsername).orElse(null);
        if (admin == null) {
            admin = userRepository.findByEmail(adminEmail).orElse(null);
        }

        if (admin != null) {
            if (admin.getRoles() == null) {
                admin.setRoles(new HashSet<>());
            }
            admin.getRoles().add(userRole);
            admin.getRoles().add(adminRole);
            userRepository.save(admin);
            logger.info("Existing admin account roles synchronized");
            return;
        }

        admin = new User();
        admin.setUsername(adminUsername);
        admin.setEmail(adminEmail);
        admin.setPassword(passwordEncoder.encode(adminPassword));
        admin.setEnabled(true);
        Set<Role> roles = new HashSet<>();
        roles.add(userRole);
        roles.add(adminRole);
        admin.setRoles(roles);
        userRepository.save(admin);
        logger.info("Development admin account initialized");
    }
}
