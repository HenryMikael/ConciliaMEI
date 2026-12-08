
CREATE TABLE IF NOT EXISTS transaction_duplicate_candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,
    transaction_id UUID NOT NULL,
    possible_duplicate_id UUID NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_duplicate_candidate_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_duplicate_candidate_transaction
        FOREIGN KEY (user_id, transaction_id)
        REFERENCES transactions(user_id, id)
        ON DELETE CASCADE,

    CONSTRAINT fk_duplicate_candidate_possible_duplicate
        FOREIGN KEY (user_id, possible_duplicate_id)
        REFERENCES transactions(user_id, id)
        ON DELETE CASCADE,

    CONSTRAINT chk_duplicate_candidate_status
        CHECK (status IN ('pending', 'confirmed', 'dismissed')),

    CONSTRAINT chk_duplicate_candidate_different_transactions
        CHECK (transaction_id <> possible_duplicate_id),

    CONSTRAINT uq_duplicate_candidate_pair
        UNIQUE (transaction_id, possible_duplicate_id)
);

CREATE INDEX IF NOT EXISTS idx_duplicate_candidates_user_status
    ON transaction_duplicate_candidates (user_id, status);
