package com.example.practice.config;

import jakarta.persistence.Timeout;
import org.hibernate.Timeouts;
import org.hibernate.dialect.MySQLDialect;
import org.hibernate.dialect.RowLockStrategy;
import org.hibernate.dialect.lock.spi.ConnectionLockTimeoutStrategy;
import org.hibernate.dialect.lock.spi.LockTimeoutType;
import org.hibernate.dialect.lock.spi.LockingSupport;
import org.hibernate.dialect.lock.spi.OuterJoinLockingType;

import static org.hibernate.dialect.lock.internal.MySQLLockingSupport.MYSQL_LOCKING_SUPPORT;

/**
 * Hibernate 7 MySQLDialect configured for TiDB Cloud SQL compatibility.
 *
 * <p>Keeps application locking and transaction logic unchanged while aligning
 * generated SQL syntax with what TiDB supports:
 * <ul>
 *   <li>Uses {@code FOR UPDATE} instead of {@code FOR UPDATE OF <alias>}</li>
 *   <li>Uses {@code LOCK IN SHARE MODE} instead of {@code FOR SHARE}</li>
 *   <li>Reports {@code NOWAIT} supported and {@code SKIP LOCKED} unsupported</li>
 *   <li>Reports {@code LATERAL} joins unsupported (parse-only in TiDB)</li>
 * </ul>
 */
public class TiDBMySQLDialect extends MySQLDialect {

    private static final LockingSupport TIDB_LOCKING_SUPPORT = new TiDBLockingSupport();

    @Override
    protected boolean supportsAliasLocks() {
        return false;
    }

    @Override
    protected boolean supportsForShare() {
        return false;
    }

    @Override
    public boolean supportsLateral() {
        return false;
    }

    @Override
    public LockingSupport getLockingSupport() {
        return TIDB_LOCKING_SUPPORT;
    }

    private static final class TiDBLockingSupport
            implements LockingSupport, LockingSupport.Metadata {

        @Override
        public Metadata getMetadata() {
            return this;
        }

        @Override
        public LockTimeoutType getLockTimeoutType(Timeout timeout) {
            return timeout.milliseconds() == Timeouts.NO_WAIT_MILLI
                    ? LockTimeoutType.QUERY
                    : LockTimeoutType.NONE;
        }

        @Override
        public boolean supportsWait() {
            return false;
        }

        @Override
        public boolean supportsNoWait() {
            return true;
        }

        @Override
        public boolean supportsSkipLocked() {
            return false;
        }

        @Override
        public RowLockStrategy getWriteRowLockStrategy() {
            return RowLockStrategy.NONE;
        }

        @Override
        public OuterJoinLockingType getOuterJoinLockingType() {
            return OuterJoinLockingType.UNSUPPORTED;
        }

        @Override
        public ConnectionLockTimeoutStrategy getConnectionLockTimeoutStrategy() {
            return MYSQL_LOCKING_SUPPORT.getConnectionLockTimeoutStrategy();
        }
    }
}
