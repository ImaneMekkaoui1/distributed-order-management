package ma.enset.sdia.customerservice.query;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.customer.CustomerApi.*;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/customers/queries")
@RequiredArgsConstructor
public class CustomerQueryController {

    private final QueryGateway queryGateway;

    @GetMapping
    public CompletableFuture<List<CustomerResponseDTO>> getAllCustomers() {
        return queryGateway.query(new GetAllCustomersQuery(),
                        ResponseTypes.instanceOf(CustomerListResponse.class))
                .thenApply(CustomerListResponse::getItems);
    }

    @GetMapping("/{id}")
    public CompletableFuture<CustomerResponseDTO> getCustomerById(@PathVariable String id) {
        return queryGateway.query(new GetCustomerByIdQuery(id),
                ResponseTypes.instanceOf(CustomerResponseDTO.class));
    }
}
