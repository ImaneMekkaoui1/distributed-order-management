package ma.enset.sdia.customerservice.command;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.customer.CustomerApi.*;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/customers/commands")
@RequiredArgsConstructor
public class CustomerCommandController {

    private final CommandGateway commandGateway;

    @PostMapping
    public CompletableFuture<ResponseEntity<Map<String, String>>> createCustomer(@Valid @RequestBody CustomerRequest request) {
        String id = UUID.randomUUID().toString();
        return commandGateway.send(CreateCustomerCommand.builder()
                        .id(id)
                        .nom(request.getNom())
                        .adresse(request.getAdresse())
                        .email(request.getEmail())
                        .telephone(request.getTelephone())
                        .build())
                .thenApply(res -> ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", id, "status", "CREATED")));
    }

    @PutMapping("/{id}")
    public CompletableFuture<ResponseEntity<Map<String, String>>> updateCustomer(
            @PathVariable String id,
            @Valid @RequestBody CustomerRequest request) {
        return commandGateway.send(UpdateCustomerCommand.builder()
                        .id(id)
                        .nom(request.getNom())
                        .adresse(request.getAdresse())
                        .email(request.getEmail())
                        .telephone(request.getTelephone())
                        .build())
                .thenApply(res -> ResponseEntity.ok(Map.of("id", id, "status", "UPDATED")));
    }

    @DeleteMapping("/{id}")
    public CompletableFuture<ResponseEntity<Map<String, String>>> deleteCustomer(@PathVariable String id) {
        return commandGateway.send(new DeleteCustomerCommand(id))
                .thenApply(res -> ResponseEntity.ok(Map.of("id", id, "status", "DELETED")));
    }

    @Data
    public static class CustomerRequest {
        @NotBlank(message = "Le nom est obligatoire")
        private String nom;
        @NotBlank(message = "L'adresse est obligatoire")
        private String adresse;
        @NotBlank(message = "L'email est obligatoire")
        @Email(message = "Format email invalide")
        private String email;
        @NotBlank(message = "Le téléphone est obligatoire")
        private String telephone;
    }
}
