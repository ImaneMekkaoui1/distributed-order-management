package ma.enset.sdia.analyticsservice.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WindowAnalyticsDTO {
    private Instant windowStart;
    private Instant windowEnd;
    private long orderCount;
    private double totalAmount;
}
