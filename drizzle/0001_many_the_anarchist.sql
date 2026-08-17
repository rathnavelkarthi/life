CREATE TABLE `user_saves` (
	`userId` int NOT NULL,
	`payload` text NOT NULL,
	`checksum` varchar(16),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_saves_userId` PRIMARY KEY(`userId`)
);
