package ma.enset.sdia.commonapi.customer;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.axonframework.modelling.command.TargetAggregateIdentifier;

public final class CustomerApi {
    private CustomerApi() {}

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CreateCustomerCommand {
        @TargetAggregateIdentifier
        private String id;
        private String nom;
        private String adresse;
        private String email;
        private String telephone;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class UpdateCustomerCommand {
        @TargetAggregateIdentifier
        private String id;
        private String nom;
        private String adresse;
        private String email;
        private String telephone;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class DeleteCustomerCommand {
        @TargetAggregateIdentifier
        private String id;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CustomerCreatedEvent {
        private String id;
        private String nom;
        private String adresse;
        private String email;
        private String telephone;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CustomerUpdatedEvent {
        private String id;
        private String nom;
        private String adresse;
        private String email;
        private String telephone;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class CustomerDeletedEvent {
        private String id;
    }

    @Data @NoArgsConstructor
    public static class GetAllCustomersQuery {
        private String scope = "ALL";
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class GetCustomerByIdQuery {
        private String id;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CustomerResponseDTO {
        private String id;
        private String nom;
        private String adresse;
        private String email;
        private String telephone;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class CustomerListResponse {
        private java.util.List<CustomerResponseDTO> items;
    }
}
