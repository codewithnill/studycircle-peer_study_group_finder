-- CreateTable
CREATE TABLE "group_join_questions" (
    "id" SERIAL NOT NULL,
    "group_id" INTEGER NOT NULL,
    "position" SMALLINT NOT NULL,
    "question" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "group_join_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "join_request_answers" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "position" SMALLINT NOT NULL,
    "question" VARCHAR(200) NOT NULL,
    "answer" VARCHAR(500) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "join_request_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "group_join_questions_group_id_position_key" ON "group_join_questions"("group_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "join_request_answers_request_id_position_key" ON "join_request_answers"("request_id", "position");

-- AddForeignKey
ALTER TABLE "group_join_questions" ADD CONSTRAINT "group_join_questions_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_request_answers" ADD CONSTRAINT "join_request_answers_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "join_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
