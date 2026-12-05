package com.example.demo.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.stereotype.Component;

/**
 * JPA AttributeConverter that transparently encrypts sensitive database columns
 * using AES-256-GCM before persisting and decrypts on read.
 */
@Converter
@Component
public class SensitiveStringConverter implements AttributeConverter<String, String> {

    private static CryptoService cryptoService;

    public SensitiveStringConverter(CryptoService cryptoService) {
        SensitiveStringConverter.cryptoService = cryptoService;
    }

    @Override
    public String convertToDatabaseColumn(String attribute) {
        if (attribute == null || cryptoService == null) {
            return attribute;
        }
        return cryptoService.encryptSensitive(attribute);
    }

    @Override
    public String convertToEntityAttribute(String dbData) {
        if (dbData == null || cryptoService == null) {
            return dbData;
        }
        return cryptoService.decryptSensitive(dbData);
    }
}
