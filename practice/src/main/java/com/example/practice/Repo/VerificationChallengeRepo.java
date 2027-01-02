package com.example.practice.Repo;

import com.example.practice.Entity.User;
import com.example.practice.Entity.VerificationChallenge;
import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.Entity.VerificationStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface VerificationChallengeRepo extends JpaRepository<VerificationChallenge, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<VerificationChallenge> findWithLockByChallengeIdAndUser(String challengeId, User user);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<VerificationChallenge> findWithLockByVerificationTokenHashAndUserAndPurpose(
            String verificationTokenHash,
            User user,
            VerificationPurpose purpose
    );

    Optional<VerificationChallenge> findTopByUserAndPurposeOrderByCreatedAtDesc(
            User user, VerificationPurpose purpose);

    long countByUserAndPurposeAndCreatedAtAfter(
            User user, VerificationPurpose purpose, LocalDateTime after);

    @Query("""
            SELECT COALESCE(SUM(c.attempts), 0)
            FROM VerificationChallenge c
            WHERE c.user = :user
              AND c.purpose = :purpose
              AND c.createdAt > :after
            """)
    long sumAttemptsSince(
            @Param("user") User user,
            @Param("purpose") VerificationPurpose purpose,
            @Param("after") LocalDateTime after);

    List<VerificationChallenge> findByUserAndPurposeAndStatusIn(
            User user, VerificationPurpose purpose, Collection<VerificationStatus> statuses);

    // --- Email-bound queries for pre-account flows (e.g. REGISTER_EMAIL) ---

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<VerificationChallenge> findWithLockByChallengeIdAndTargetEmailAndPurpose(
            String challengeId, String targetEmail, VerificationPurpose purpose);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<VerificationChallenge> findWithLockByVerificationTokenHashAndTargetEmailAndPurpose(
            String verificationTokenHash, String targetEmail, VerificationPurpose purpose);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<VerificationChallenge> findWithLockByTargetEmailAndPurposeAndStatusIn(
            String targetEmail, VerificationPurpose purpose, Collection<VerificationStatus> statuses);

    Optional<VerificationChallenge> findTopByTargetEmailAndPurposeOrderByCreatedAtDesc(
            String targetEmail, VerificationPurpose purpose);

    long countByTargetEmailAndPurposeAndCreatedAtAfter(
            String targetEmail, VerificationPurpose purpose, LocalDateTime after);

    @Query("""
            SELECT COALESCE(SUM(c.attempts), 0)
            FROM VerificationChallenge c
            WHERE c.targetEmail = :targetEmail
              AND c.purpose = :purpose
              AND c.createdAt > :after
            """)
    long sumAttemptsByEmailSince(
            @Param("targetEmail") String targetEmail,
            @Param("purpose") VerificationPurpose purpose,
            @Param("after") LocalDateTime after);

    @Modifying
    @Query("""
            DELETE FROM VerificationChallenge c
            WHERE c.status IN :statuses
              AND c.createdAt < :cutoff
            """)
    int deleteObsoleteBefore(
            @Param("statuses") Collection<VerificationStatus> statuses,
            @Param("cutoff") LocalDateTime cutoff);
}
