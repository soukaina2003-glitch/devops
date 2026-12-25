package com.ecommerce.service;

import com.ecommerce.dto.StoreSettingsDTO;
import com.ecommerce.entity.StoreSettings;
import com.ecommerce.repository.StoreSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SettingsService {

    private static final Long DEFAULT_SETTINGS_ID = 1L;
    private final StoreSettingsRepository storeSettingsRepository;

    @Transactional
    public StoreSettings getOrCreateEntity() {
        return storeSettingsRepository.findById(DEFAULT_SETTINGS_ID)
                .orElseGet(() -> {
                    StoreSettings settings = new StoreSettings();
                    settings.setId(DEFAULT_SETTINGS_ID);
                    settings.setStoreName("EcomFlow");
                    settings.setStoreEmail("contact@ecomflow.ma");
                    settings.setStoreDescription("Plateforme E-Commerce & Gestion de Stock professionnelle");
                    settings.setCurrency("MAD");
                    settings.setLanguage("fr");
                    settings.setShippingFee(BigDecimal.ZERO);
                    settings.setFreeShippingThreshold(new BigDecimal("500.00"));
                    settings.setDefaultLowStockThreshold(10);
                    return storeSettingsRepository.save(settings);
                });
    }

    @Transactional
    public StoreSettingsDTO getSettings() {
        return mapToDTO(getOrCreateEntity());
    }

    @Transactional
    public StoreSettingsDTO updateSettings(StoreSettingsDTO dto) {
        StoreSettings settings = getOrCreateEntity();
        settings.setStoreName(dto.getStoreName());
        settings.setStoreLogoUrl(dto.getStoreLogoUrl() != null ? dto.getStoreLogoUrl() : "");
        settings.setStoreEmail(dto.getStoreEmail());
        settings.setStoreDescription(dto.getStoreDescription());
        settings.setCurrency(dto.getCurrency());
        settings.setLanguage(dto.getLanguage());
        if (dto.getShippingFee() != null) {
            settings.setShippingFee(dto.getShippingFee());
        }
        if (dto.getFreeShippingThreshold() != null) {
            settings.setFreeShippingThreshold(dto.getFreeShippingThreshold());
        }
        if (dto.getDefaultLowStockThreshold() != null) {
            settings.setDefaultLowStockThreshold(dto.getDefaultLowStockThreshold());
        }
        return mapToDTO(storeSettingsRepository.save(settings));
    }

    private StoreSettingsDTO mapToDTO(StoreSettings s) {
        StoreSettingsDTO dto = new StoreSettingsDTO();
        dto.setStoreName(s.getStoreName());
        dto.setStoreLogoUrl(s.getStoreLogoUrl());
        dto.setStoreEmail(s.getStoreEmail());
        dto.setStoreDescription(s.getStoreDescription());
        dto.setCurrency(s.getCurrency());
        dto.setLanguage(s.getLanguage());
        dto.setShippingFee(s.getShippingFee());
        dto.setFreeShippingThreshold(s.getFreeShippingThreshold());
        dto.setDefaultLowStockThreshold(s.getDefaultLowStockThreshold());
        dto.setUpdatedAt(s.getUpdatedAt());
        return dto;
    }
}
