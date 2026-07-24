<?php

declare(strict_types=1);

namespace Lumen\Repositories;

use PDO;

final class UserRepository
{
    public function __construct(private PDO $db)
    {
    }

    public function ensureDemoUser(array $authConfig): void
    {
        $email = strtolower(trim((string) ($authConfig['email'] ?? 'clifford@lumen.app')));
        if ($email === '' || $this->findByEmail($email)) {
            return;
        }

        $this->create([
            'id' => 'user-demo',
            'name' => (string) ($authConfig['name'] ?? 'Clifford'),
            'email' => $email,
            'password' => (string) ($authConfig['password'] ?? 'lumen'),
            'avatarUrl' => '/clifford-avatar.png',
        ]);
    }

    public function findByEmail(string $email): ?array
    {
        $stmt = $this->db->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([strtolower(trim($email))]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public function findById(string $id): ?array
    {
        $stmt = $this->db->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    /**
     * @param array{id?:string,name:string,email:string,password:string,avatarUrl?:string} $input
     */
    public function create(array $input): array
    {
        $id = $input['id'] ?? ('user-' . bin2hex(random_bytes(8)));
        $email = strtolower(trim($input['email']));
        $name = trim($input['name']);
        $avatar = $input['avatarUrl'] ?? '/clifford-avatar.png';
        $createdAt = date('c');
        $hash = password_hash($input['password'], PASSWORD_DEFAULT);

        $stmt = $this->db->prepare(
            'INSERT INTO users (id, name, email, password_hash, avatar_url, created_at)
             VALUES (?,?,?,?,?,?)'
        );
        $stmt->execute([$id, $name, $email, $hash, $avatar, $createdAt]);

        return $this->publicUser([
            'id' => $id,
            'name' => $name,
            'email' => $email,
            'avatar_url' => $avatar,
            'created_at' => $createdAt,
        ]);
    }

    public function verifyPassword(array $userRow, string $password): bool
    {
        return password_verify($password, (string) ($userRow['password_hash'] ?? ''));
    }

    public function publicUser(array $row): array
    {
        return [
            'id' => $row['id'],
            'name' => $row['name'],
            'email' => $row['email'],
            'avatarUrl' => $row['avatar_url'] ?? '/clifford-avatar.png',
            'createdAt' => $row['created_at'] ?? null,
        ];
    }
}
