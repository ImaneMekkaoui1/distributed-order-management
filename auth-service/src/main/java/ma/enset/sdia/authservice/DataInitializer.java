package ma.enset.sdia.authservice;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.authservice.model.AppUser;
import ma.enset.sdia.authservice.repository.AppUserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByUsername("imane")) {
            userRepository.save(AppUser.builder()
                    .username("imane")
                    .email("imane.mekkaoui@enset.ma")
                    .password(passwordEncoder.encode("password123"))
                    .role("ADMIN")
                    .build());
        }
        if (!userRepository.existsByUsername("user")) {
            userRepository.save(AppUser.builder()
                    .username("user")
                    .email("user@enset.ma")
                    .password(passwordEncoder.encode("password123"))
                    .role("USER")
                    .build());
        }
    }
}
