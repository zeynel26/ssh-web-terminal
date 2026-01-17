package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"regexp"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/gorilla/websocket"
	"golang.org/x/crypto/bcrypt"
	"golang.org/x/crypto/ssh"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
	_ "modernc.org/sqlite"
)

// --- GOOGLE BAĞLANTISI ---
var googleClientID = "BURAYA_CLIENT_ID_GIRILECEK"
var googleClientSecret = "BURAYA_CLIENT_SECRET_GIRILECEK"
// -------------------------------------------

var db *sql.DB
var jwtKey = []byte("gizli_anahtar_buraya")

var googleOauthConfig = &oauth2.Config{
	ClientID:     googleClientID,
	ClientSecret: googleClientSecret,
	RedirectURL:  "http://localhost:8080/auth/google/callback",
	Scopes:       []string{"https://www.googleapis.com/auth/userinfo.email", "https://www.googleapis.com/auth/userinfo.profile"},
	Endpoint:     google.Endpoint,
}

var upgrader = websocket.Upgrader{CheckOrigin: func(r *http.Request) bool { return true }}

type User struct {
	ID       int    `json:"id"`
	Email    string `json:"email"`
	Password string `json:"password"`
	GoogleID string `json:"google_id"`
}

type Connection struct {
	ID       int    `json:"id"`
	UserID   int    `json:"user_id"`
	Name     string `json:"name"`
	Host     string `json:"host"`
	Port     string `json:"port"`
	Username string `json:"username"`
	Password string `json:"password"`
}

type Claims struct {
	UserID int `json:"user_id"`
	jwt.RegisteredClaims
}

func main() {
	var err error
	db, err = sql.Open("sqlite", "./ssh_terminal.db")
	if err != nil {
		log.Fatal("Veritabanı hatası:", err)
	}
	defer db.Close()
	createTables()

	r := gin.Default()
	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	r.POST("/register", registerHandler)
	r.POST("/login", loginHandler)
	r.POST("/connections", addConnectionHandler)
	r.GET("/connections", getConnectionsHandler)
	r.GET("/ws/ssh/:id", sshWebSocketHandler)

	// GOOGLE ROUTES
	r.GET("/auth/google", handleGoogleLogin)
	r.GET("/auth/google/callback", handleGoogleCallback)

	log.Println("Sunucu 8080 portunda hazır! 🚀")
	r.Run(":8080")
}

// 1. Google'a Yönlendirme
func handleGoogleLogin(c *gin.Context) {
	url := googleOauthConfig.AuthCodeURL("randomstate")
	c.Redirect(http.StatusTemporaryRedirect, url)
}


func handleGoogleCallback(c *gin.Context) {
	code := c.Query("code")
	token, err := googleOauthConfig.Exchange(context.Background(), code)
	if err != nil {
		c.String(http.StatusInternalServerError, "Token hatası")
		return
	}

	resp, err := http.Get("https://www.googleapis.com/oauth2/v2/userinfo?access_token=" + token.AccessToken)
	if err != nil {
		c.String(http.StatusInternalServerError, "Kullanıcı bilgisi alınamadı")
		return
	}
	defer resp.Body.Close()

	var googleUser struct {
		ID    string `json:"id"`
		Email string `json:"email"`
	}
	json.NewDecoder(resp.Body).Decode(&googleUser)

	// Veritabanında var mı bak
	var dbUser User
	err = db.QueryRow("SELECT id FROM users WHERE email = ?", googleUser.Email).Scan(&dbUser.ID)
	
	if err == sql.ErrNoRows {
		// Yoksa kaydet
		res, _ := db.Exec("INSERT INTO users (email, password, google_id) VALUES (?, ?, ?)", googleUser.Email, "google_login", googleUser.ID)
		id, _ := res.LastInsertId()
		dbUser.ID = int(id)
	}

	
	expirationTime := time.Now().Add(24 * time.Hour)
	claims := &Claims{
		UserID: dbUser.ID,
		RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(expirationTime)},
	}
	jwtToken := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, _ := jwtToken.SignedString(jwtKey)

	
	c.Redirect(http.StatusPermanentRedirect, "http://localhost:5173/login?token="+tokenString+"&user_id="+fmt.Sprint(dbUser.ID))
}


func registerHandler(c *gin.Context) {
	var user User
	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Eksik veri"})
		return
	}

	// 1. KONTROL: E-posta formatı doğru mu?
	if !isValidEmail(user.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Geçersiz e-posta formatı!"})
		return
	}

	// 2. KONTROL: Şifre en az 6 karakter mi?
	if !isValidPassword(user.Password) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Şifre en az 6 karakter olmalıdır!"})
		return
	}

	hashedPassword, _ := bcrypt.GenerateFromPassword([]byte(user.Password), bcrypt.DefaultCost)
	_, err := db.Exec("INSERT INTO users (email, password) VALUES (?, ?)", user.Email, string(hashedPassword))
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Bu e-posta zaten kayıtlı"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Kayıt başarılı! Giriş yapabilirsiniz."})
}

func loginHandler(c *gin.Context) {
	var user User
	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Eksik veri"})
		return
	}
	var dbUser User
	row := db.QueryRow("SELECT id, password FROM users WHERE email = ?", user.Email)
	err := row.Scan(&dbUser.ID, &dbUser.Password)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Kullanıcı bulunamadı"})
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(dbUser.Password), []byte(user.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Hatalı şifre"})
		return
	}
	expirationTime := time.Now().Add(24 * time.Hour)
	claims := &Claims{UserID: dbUser.ID, RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(expirationTime)}}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, _ := token.SignedString(jwtKey)
	c.JSON(http.StatusOK, gin.H{"token": tokenString, "user_id": dbUser.ID})
}

func addConnectionHandler(c *gin.Context) {
	var conn Connection
	if err := c.ShouldBindJSON(&conn); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Eksik veri"})
		return
	}
	_, err := db.Exec("INSERT INTO connections (user_id, name, host, port, username, password) VALUES (?, ?, ?, ?, ?, ?)",
		conn.UserID, conn.Name, conn.Host, conn.Port, conn.Username, conn.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Kaydedilemedi"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Bağlantı kaydedildi!"})
}

func getConnectionsHandler(c *gin.Context) {
	userID := c.Query("user_id")
	rows, _ := db.Query("SELECT id, name, host, port, username, password FROM connections WHERE user_id = ?", userID)
	defer rows.Close()
	var connections []Connection
	for rows.Next() {
		var conn Connection
		rows.Scan(&conn.ID, &conn.Name, &conn.Host, &conn.Port, &conn.Username, &conn.Password)
		connections = append(connections, conn)
	}
	if connections == nil { connections = []Connection{} }
	c.JSON(http.StatusOK, connections)
}

func sshWebSocketHandler(c *gin.Context) {
	connID := c.Param("id")
	var conn Connection
	err := db.QueryRow("SELECT host, port, username, password FROM connections WHERE id = ?", connID).Scan(&conn.Host, &conn.Port, &conn.Username, &conn.Password)
	if err != nil { return }
	
	config := &ssh.ClientConfig{
		User: conn.Username,
		Auth: []ssh.AuthMethod{ssh.Password(conn.Password)},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout: 5 * time.Second,
	}
	client, err := ssh.Dial("tcp", fmt.Sprintf("%s:%s", conn.Host, conn.Port), config)
	if err != nil { return }
	defer client.Close()

	session, _ := client.NewSession()
	defer session.Close()

	ws, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil { return }
	defer ws.Close()

	stdin, _ := session.StdinPipe()
	stdout, _ := session.StdoutPipe()
	stderr, _ := session.StderrPipe()

	modes := ssh.TerminalModes{ssh.ECHO: 1, ssh.TTY_OP_ISPEED: 14400, ssh.TTY_OP_OSPEED: 14400}
	session.RequestPty("xterm", 40, 80, modes)
	session.Shell()

	go func() {
		buf := make([]byte, 1024)
		for {
			n, err := stdout.Read(buf); if err != nil { return }
			ws.WriteMessage(websocket.BinaryMessage, buf[:n])
		}
	}()
	go func() {
		buf := make([]byte, 1024)
		for {
			n, err := stderr.Read(buf); if err != nil { return }
			ws.WriteMessage(websocket.BinaryMessage, buf[:n])
		}
	}()
	for {
		_, msg, err := ws.ReadMessage(); if err != nil { break }
		stdin.Write(msg)
	}
}

func createTables() {
	sql := `
	CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE, password TEXT, google_id TEXT);
	CREATE TABLE IF NOT EXISTS connections (id INTEGER PRIMARY KEY, user_id INTEGER, name TEXT, host TEXT, port TEXT, username TEXT, password TEXT);`
	db.Exec(sql)
}

// E-posta formatı kontrolü
func isValidEmail(email string) bool {
	// Basit bir regex: biryazi@biryazi.nokta
	re := regexp.MustCompile(`^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,4}$`)
	return re.MatchString(email)
}

// Şifre gücü kontrolü (En az 6 karakter)
func isValidPassword(password string) bool {
	if len(password) < 6 {
		return false
	}
	return true
}