param(
    [string]$ApiUrl = "http://localhost:8080/api/v1"
)

Write-Host "The development catalog is seeded automatically by DataInitializer."
Write-Host "Set SEED_DEMO_DATA=true and restart Spring Boot to initialize/update demo data."

try {
    $response = Invoke-RestMethod -Uri "$ApiUrl/products?page=0&size=100" -Method Get
    Write-Host "Products available from PostgreSQL: $($response.totalElements)"
    $response.content | Format-Table id, name, price, stockQuantity, categoryName
} catch {
    Write-Error "Could not read products from $ApiUrl. Start the backend and verify its API URL."
}
