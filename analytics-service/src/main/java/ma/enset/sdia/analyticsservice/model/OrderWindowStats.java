package ma.enset.sdia.analyticsservice.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderWindowStats {
    private long orderCount;
    private double totalAmount;

    public OrderWindowStats add(double amount) {
        return OrderWindowStats.builder()
                .orderCount(this.orderCount + 1)
                .totalAmount(Math.round((this.totalAmount + amount) * 100.0) / 100.0)
                .build();
    }
}
