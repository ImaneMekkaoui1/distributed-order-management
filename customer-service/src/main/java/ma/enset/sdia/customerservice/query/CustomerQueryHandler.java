package ma.enset.sdia.customerservice.query;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.customer.CustomerApi.*;
import org.axonframework.queryhandling.QueryHandler;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerQueryHandler {

    private final CustomerRepository customerRepository;

    @QueryHandler
    public CustomerListResponse handle(GetAllCustomersQuery query) {
        return new CustomerListResponse(customerRepository.findAll().stream()
                .map(this::toDto)
                .toList());
    }

    @QueryHandler
    public CustomerResponseDTO handle(GetCustomerByIdQuery query) {
        return customerRepository.findById(query.getId())
                .map(this::toDto)
                .orElseThrow(() -> new RuntimeException("Client introuvable avec id: " + query.getId()));
    }

    private CustomerResponseDTO toDto(CustomerEntity entity) {
        return CustomerResponseDTO.builder()
                .id(entity.getId())
                .nom(entity.getNom())
                .adresse(entity.getAdresse())
                .email(entity.getEmail())
                .telephone(entity.getTelephone())
                .build();
    }
}
